import { sequelize } from "../config/db.js";
import { Op } from "sequelize";
import { env } from "../config/env.js";
import { redis } from "../config/redis.js";
import { logger } from "../config/logger.js";
import { Service } from "../models/Service.js";
import { Client } from "../models/Client.js";
import { Appointment } from "../models/Appointment.js";
import { AppointmentService } from "../models/AppointmentService.js";
import { AppointmentAddon } from "../models/AppointmentAddon.js";
import { Payment } from "../models/Payment.js";
import { formatMySQLDate, fromDB } from "../utils/timezone.js";

/**
 * @route   GET /api/v1/artists/clients
 * @desc    Fetch all clients for a specific artist
 * @access  Protected (requires valid JWT)
 */
export const getClientsByArtist = async (req, res) => {
    const artistId = req.user?.id;
    const tz = req.user?.timezone || "Asia/Kolkata";
    const { page = 1, search = "" } = req.query;
    const limit = 10;
    const offset = (page - 1) * limit;

    const cacheKey = `artist:${artistId}:clients:page:${page}:search:${search}`;

    try {
        if (!artistId) {
            logger.warn("Artist not authenticated in request context");
            return res.status(401).json({ error: "Authentication required" });
        }

        // Check Redis cache
        const cached = await redis.get(cacheKey);
        if (cached) {
            logger.info(`Cache hit for clients of artist ${artistId}`);
            return res.status(200).json(JSON.parse(cached));
        }

        const transaction = await sequelize.transaction();

        try {
            // Build where clause with search filtering
            const whereClause = {
                artist_id: artistId,
                ...(search && {
                    [Op.or]: [
                        { name: { [Op.like]: `%${search}%` } },
                        { email: { [Op.like]: `%${search}%` } },
                        { phone: { [Op.like]: `%${search}%` } },
                    ],
                }),
            };

            // Fetch paginated clients
            const { rows: clients, count } = await Client.findAndCountAll({
                where: whereClause,
                order: [["created_at", "DESC"]],
                limit,
                offset,
                transaction,
            });

            await transaction.commit();

            if (!clients || clients.length === 0) {
                logger.info(`No clients found for artist ${artistId}`);
                return res.status(200).json({
                    message: "No clients found for this artist",
                    count: 0,
                    totalPages: 0,
                    currentPage: Number(page),
                    data: [],
                    timestamp: new Date().toISOString(),
                });
            }

            // Append STORAGE_BUCKET_URL from env (only when profile is a relative path)
            const clientsWithProfile = clients.map((client) => {
                const json = client.toJSON();
                const path = json.profile;
                let profileUrl = null;
                if (path) {
                    profileUrl = /^https?:\/\//i.test(path)
                        ? path
                        : `${env.STORAGE.BUCKET_URL}${path}`;
                }

                return {
                    ...json,
                    profile: profileUrl,
                    created_at: json.created_at
                        ? fromDB(json.created_at, tz)
                        : null,
                    updated_at: json.updated_at
                        ? fromDB(json.updated_at, tz)
                        : null,
                };
            });

            const responsePayload = {
                message: "Clients fetched successfully",
                count: clientsWithProfile.length,
                totalRecords: count,
                totalPages: Math.ceil(count / limit),
                currentPage: Number(page),
                data: clientsWithProfile,
                timestamp: new Date().toISOString(),
            };

            // Cache for 5 minutes
            await redis.setEx(cacheKey, 300, JSON.stringify(responsePayload));
            logger.info(
                `Fetched ${clients.length} clients for artist ${artistId} (page ${page})`
            );

            return res.status(200).json(responsePayload);
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error while fetching clients");
            return res.status(500).json({
                error: "Failed to fetch clients due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in getClientsByArtist");
        return res.status(500).json({
            error: "Something went wrong while fetching clients",
            details: err.message,
        });
    }
};

/**
 * @route   GET /api/v1/artists/clients/:clientId
 * @desc    Fetch a specific client by ID for a given artist
 * @access  Protected (requires valid JWT)
 */
export const getClientById = async (req, res) => {
    const artistId = req.user?.id;
    const { clientId } = req.params;
    const cacheKey = `artist:${artistId}:client:${clientId}`;

    try {
        // Validate request parameters
        if (!artistId || !clientId) {
            logger.warn("Missing authentication or Client Id in request");
            return res
                .status(401)
                .json({ error: "Authentication and Client ID are required" });
        }

        // Check Redis cache
        const cached = await redis.get(cacheKey);
        if (cached) {
            logger.info(
                `Cache hit for client ${clientId} of artist ${artistId}`
            );
            return res.status(200).json(JSON.parse(cached));
        }

        // Begin transaction for consistent read
        const transaction = await sequelize.transaction();

        try {
            // Fetch client record
            const client = await Client.findOne({
                where: { id: clientId, artist_id: artistId },
                transaction,
            });

            await transaction.commit();

            // Handle not found
            if (!client) {
                logger.warn(
                    `Client with ID ${clientId} not found for artist ${artistId}`
                );
                return res.status(404).json({
                    message: "Client not found",
                    timestamp: new Date().toISOString(),
                });
            }

            // Append STORAGE_BUCKET_URL from env for a single client
            const raw = client.toJSON();
            const path = raw.profile;
            let profileUrl = null;
            if (path) {
                profileUrl = /^https?:\/\//i.test(path)
                    ? path
                    : `${env.STORAGE.BUCKET_URL}${path}`;
            }
            const clientWithProfile = { ...raw, profile: profileUrl };

            // Fetch this client's appointments with services and addons
            const appointments = await Appointment.findAll({
                where: { artist_id: artistId, client_id: clientId },
                include: [
                    { model: AppointmentService, as: "services" },
                    { model: AppointmentAddon, as: "addons" },
                ],
                order: [["start_at", "DESC"]],
            });

            // Compute summary metrics
            const now = new Date();
            const totalAppointments = appointments.length;
            const totalUpcoming = appointments.filter((a) => {
                const start = a.start_at ? new Date(a.start_at) : null;
                return (
                    (a.status === "pending" || a.status === "scheduled") &&
                    start &&
                    start >= now
                );
            }).length;
            const totalCompleted = appointments.filter(
                (a) => a.status === "completed"
            ).length;

            const totalPayment = appointments.reduce(
                (sum, a) => sum + Number(a.subtotal || 0),
                0
            );
            const appointmentIds = appointments.map((a) => a.id);
            const receivedRaw = appointmentIds.length
                ? await Payment.sum("payment_amount", {
                      where: {
                          artist_id: artistId,
                          appointment_id: appointmentIds,
                      },
                  })
                : 0;
            const totalReceived = Number(receivedRaw || 0);
            const totalPending = Math.max(totalPayment - totalReceived, 0);

            // Cache for 5 minutes
            const responsePayload = {
                message: "Client fetched successfully",
                data: {
                    ...clientWithProfile,
                    total_appointment_count: totalAppointments,
                    total_upcoming_appointment_count: totalUpcoming,
                    total_completed_appointment_count: totalCompleted,
                    total_payment: Number(totalPayment.toFixed(2)),
                    total_payment_received: Number(totalReceived.toFixed(2)),
                    total_payment_pending: Number(totalPending.toFixed(2)),
                    appointments,
                },
                timestamp: new Date().toISOString(),
            };

            await redis.setEx(cacheKey, 300, JSON.stringify(responsePayload));
            logger.info(`Fetched client ID ${clientId} for artist ${artistId}`);

            // Return response
            return res.status(200).json(responsePayload);
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error while fetching client");
            return res.status(500).json({
                error: "Failed to fetch client due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in getClientById");
        return res.status(500).json({
            error: "Something went wrong while fetching client",
            details: err.message,
        });
    }
};

/**
 * @route   POST /api/v1/artists/clients
 * @desc    Create a new client for a specific artist
 * @access  Protected (requires valid JWT)
 */
export const createClient = async (req, res) => {
    const artistId = req.user?.id;
    const name = req.body.client_name;
    const email = req.body.client_email;
    const phone = req.body.client_phone;
    const gender = req.body.client_gender;
    const dob = req.body.client_date_of_birth; // YYYY-MM-DD
    const address = req.body.client_address;
    const city = req.body.client_city;
    const state = req.body.client_state;
    const country = req.body.client_country;
    const { notes } = req.body;

    try {
        // Validate request parameters
        if (!artistId) {
            logger.warn("Artist not authenticated in request context");
            return res.status(401).json({ error: "Authentication required" });
        }

        if (!name) {
            logger.warn("Client name missing in request body");
            return res.status(400).json({ error: "Client name is required" });
        }

        // Begin transaction
        const transaction = await sequelize.transaction();

        try {
            // Prevent duplicates (same artist, same email or phone)
            if (email || phone) {
                const existingClient = await Client.findOne({
                    where: {
                        artist_id: artistId,
                        ...(email ? { email } : {}),
                        ...(phone ? { phone } : {}),
                    },
                    transaction,
                });

                if (existingClient) {
                    await transaction.rollback();
                    logger.warn(
                        `Duplicate client detected for artist ${artistId} (email/phone already exists)`
                    );
                    return res.status(409).json({
                        error: "Client with the same email or phone already exists for you",
                    });
                }
            }

            // Determine default profile image from gender
            const normalizedGender = (gender ?? "")
                .toString()
                .trim()
                .toLowerCase();
            let profile = "/clients/profile/avatar.png";
            if (normalizedGender === "female")
                profile = "/clients/profile/female.png";
            else if (normalizedGender === "male")
                profile = "/clients/profile/male.png";

            // Create new client record (maps new payload fields)
            const newClient = await Client.create(
                {
                    artist_id: artistId,
                    name,
                    email,
                    phone,
                    gender,
                    dob,
                    address,
                    city,
                    state,
                    country,
                    profile,
                    notes,
                },
                { transaction }
            );

            await transaction.commit();

            // Invalidate related Redis cache
            const cacheKey = `artist:${artistId}:clients`;
            await redis.del(cacheKey);
            logger.info(
                `Cache invalidated for ${cacheKey} after creating new client`
            );

            // Return response
            logger.info(`New client created for artist ${artistId}`, {
                clientId: newClient.id,
                name: newClient.name,
            });

            return res.status(201).json({
                message: "Client created successfully",
                data: newClient,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error during client creation");
            return res.status(500).json({
                error: "Failed to create client due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in createClient");
        return res.status(500).json({
            error: "Something went wrong while creating client",
            details: err.message,
        });
    }
};

/**
 * @route   PUT /api/v1/artists/clients/:clientId
 * @desc    Update client details for a specific artist
 * @access  Protected (requires valid JWT)
 */
export const updateClient = async (req, res) => {
    const artistId = req.user?.id;
    const { clientId } = req.params;
    const name = req.body.client_name;
    const email = req.body.client_email;
    const phone = req.body.client_phone;
    const gender = req.body.client_gender;
    const dob = req.body.client_date_of_birth; // YYYY-MM-DD
    const address = req.body.client_address;
    const city = req.body.client_city;
    const state = req.body.client_state;
    const country = req.body.client_country;
    const { notes } = req.body;

    try {
        // Validate request parameters
        if (!artistId || !clientId) {
            logger.warn("Missing authentication or clientId in request");
            return res
                .status(401)
                .json({ error: "Authentication and Client ID are required" });
        }

        // Begin transaction
        const transaction = await sequelize.transaction();

        try {
            // Check if client exists
            const client = await Client.findOne({
                where: { id: clientId, artist_id: artistId },
                transaction,
            });

            if (!client) {
                await transaction.rollback();
                logger.warn(
                    `Client with ID ${clientId} not found for artist ${artistId}`
                );
                return res.status(404).json({ message: "Client not found" });
            }

            // Prevent duplicate email/phone within same artist
            if (email || phone) {
                const existingClient = await Client.findOne({
                    where: {
                        artist_id: artistId,
                        ...(email ? { email } : {}),
                        ...(phone ? { phone } : {}),
                        id: { [Op.ne]: clientId }, // exclude current client
                    },
                    transaction,
                });

                if (existingClient) {
                    await transaction.rollback();
                    logger.warn(
                        `Duplicate client detected for artist ${artistId} (email/phone already exists)`
                    );
                    return res.status(409).json({
                        error: "Another client with the same email or phone already exists for you",
                    });
                }
            }

            // Update client
            await Client.update(
                {
                    name,
                    email,
                    phone,
                    gender,
                    dob,
                    address,
                    city,
                    state,
                    country,
                    notes,
                },
                { where: { id: clientId, artist_id: artistId }, transaction }
            );

            await transaction.commit();

            // Invalidate related Redis cache
            const cacheKeys = [
                `artist:${artistId}:clients`,
                `artist:${artistId}:client:${clientId}`,
            ];
            for (const key of cacheKeys) {
                await redis.del(key);
                logger.info(`Cache invalidated for ${key} after client update`);
            }

            // Log and send success response
            logger.info(
                `Client ID ${clientId} updated successfully for artist ${artistId}`
            );
            return res.status(200).json({
                message: "Client updated successfully",
                updated_client_id: clientId,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error during client update");
            return res.status(500).json({
                error: "Failed to update client due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in updateClient");
        return res.status(500).json({
            error: "Something went wrong while updating client",
            details: err.message,
        });
    }
};

/**
 * @route   DELETE /api/v1/artists/clients/:clientId
 * @desc    Permanently delete a client for a specific artist
 * @access  Protected (requires valid JWT)
 */
export const deleteClient = async (req, res) => {
    const artistId = req.user?.id;
    const { clientId } = req.params;

    try {
        // Validate request parameters
        if (!artistId || !clientId) {
            logger.warn("Missing authentication or clientId in request");
            return res
                .status(401)
                .json({ error: "Authentication and Client ID are required" });
        }

        // Begin transaction
        const transaction = await sequelize.transaction();

        try {
            // Verify client exists for the artist
            const client = await Client.findOne({
                where: { id: clientId, artist_id: artistId },
                transaction,
            });

            if (!client) {
                await transaction.rollback();
                logger.warn(
                    `Client with ID ${clientId} not found for artist ${artistId}`
                );
                return res.status(404).json({
                    message: "Client not found",
                    timestamp: new Date().toISOString(),
                });
            }

            // Delete the client
            await Client.destroy({
                where: { id: clientId, artist_id: artistId },
                transaction,
            });
            await transaction.commit();

            // Invalidate related Redis cache
            const cacheKeys = [
                `artist:${artistId}:clients`,
                `artist:${artistId}:client:${clientId}`,
            ];

            for (const key of cacheKeys) {
                await redis.del(key);
                logger.info(
                    `Cache invalidated for ${key} after client deletion`
                );
            }

            // Log success and send response
            logger.info(
                `Client ID ${clientId} deleted successfully for artist ${artistId}`
            );
            return res.status(200).json({
                message: "Client deleted successfully",
                deleted_client_id: clientId,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error while deleting client");
            return res.status(500).json({
                error: "Failed to delete client due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in deleteClient");
        return res.status(500).json({
            error: "Something went wrong while deleting client",
            details: err.message,
        });
    }
};
