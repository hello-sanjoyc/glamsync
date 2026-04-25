import { sequelize } from "../config/db.js";
import { Op } from "sequelize";
import { cache } from "../config/redis.js";
import { logger } from "../config/logger.js";
import { Service } from "../models/Service.js";

/**
 * @route   GET /api/v1/artists/:artistId/services
 * @desc    Fetch all active services offered by a specific artist
 * @access  Protected (requires valid JWT)
 */
export const getServicesByArtist = async (req, res) => {
    const artistId = req.user?.id;
    const cacheKey = `artist:${artistId}:services`;

    try {
        if (!artistId) {
            logger.warn("Artist ID missing in request params");
            return res.status(400).json({ error: "Artist ID is required" });
        }

        // Check Redis Cache
        const cached = await cache.get(cacheKey);
        if (cached) {
            const cachedData = JSON.parse(cached);
            if (Array.isArray(cachedData) && cachedData.length === 0) {
                logger.info(
                    `Cache hit: No services found for artist ${artistId}`
                );
                return res.status(404).json({
                    message: "No service found",
                    data: [],
                    timestamp: new Date().toISOString(),
                });
            }
            logger.info(`Cache hit for services of artist ${artistId}`);
            return res.status(200).json({
                message: "Services fetched successfully",
                count: cachedData.length,
                data: cachedData,
                timestamp: new Date().toISOString(),
            });
        }

        // Begin transaction (optional for consistent reads)
        const transaction = await sequelize.transaction();

        try {
            // Fetch active services for this artist
            const services = await Service.findAll({
                where: { artist_id: artistId, active: 1 },
                order: [["name", "ASC"]],
                transaction,
            });

            await transaction.commit();

            // Cache result for 5 minutes
            await cache.set(cacheKey, JSON.stringify(services), 300);

            // Handle no services found
            if (!services || services.length === 0) {
                logger.info(`No active services found for artist ${artistId}`);
                return res.status(404).json({
                    message: "No service found",
                    data: [],
                    timestamp: new Date().toISOString(),
                });
            }

            // Success response
            logger.info(
                `Fetched ${services.length} services for artist ${artistId}`
            );
            return res.status(200).json({
                message: "Services fetched successfully",
                count: services.length,
                data: services,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error while fetching services");
            return res.status(500).json({
                error: "Failed to fetch services due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in getServicesByArtist");
        return res.status(500).json({
            error: "Something went wrong while fetching services",
            details: err.message,
        });
    }
};

/**
 * @route   GET /api/v1/artists/:artistId/services/:serviceId
 * @desc    Fetch single service details by ID for a given artist
 * @access  Protected (requires valid JWT)
 */
export const getServiceById = async (req, res) => {
    const artistId = req.user?.id;
    const { serviceId } = req.params;
    const cacheKey = `artist:${artistId}:service:${serviceId}`;

    try {
        if (!artistId || !serviceId) {
            logger.warn("Missing artistId or serviceId in request params");
            return res
                .status(400)
                .json({ error: "Artist ID and Service ID are required" });
        }

        // Check Redis Cache
        const cached = await redis.get(cacheKey);
        if (cached) {
            logger.info(
                `Cache hit for service ${serviceId} of artist ${artistId}`
            );
            return res.status(200).json(JSON.parse(cached));
        }

        //Begi n Transaction
        const transaction = await sequelize.transaction();

        try {
            // Fetch service from DB
            const service = await Service.findOne({
                where: { id: serviceId, artist_id: artistId, active: 1 },
                transaction,
            });

            await transaction.commit();

            // Handle not found
            if (!service) {
                logger.warn(
                    `No service found with ID ${serviceId} for artist ${artistId}`
                );
                return res.status(404).json({
                    message: "Service not found",
                    timestamp: new Date().toISOString(),
                });
            }

            // Cache result for 5 minutes
            await redis.setEx(cacheKey, 300, JSON.stringify(service));

            logger.info(
                `Fetched service ID ${serviceId} for artist ${artistId}`
            );
            return res.status(200).json({
                message: "Service fetched successfully",
                data: service,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error while fetching service");
            return res.status(500).json({
                error: "Failed to fetch service due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in getServiceById");
        return res.status(500).json({
            error: "Something went wrong while fetching service",
            details: err.message,
        });
    }
};

/**
 * @route   POST /api/v1/artists/services
 * @desc    Create a new service for an artist (service name must be unique per artist)
 * @access  Protected (requires valid JWT)
 */
export const createService = async (req, res) => {
    const artistId = req.user?.id;
    const { name, description, base_price, duration_mins } = req.body;

    try {
        // Validate required fields
        if (!artistId) {
            logger.warn("Artist ID missing in request params");
            return res.status(400).json({ error: "Artist ID is required" });
        }

        if (!name || !base_price || !duration_mins) {
            logger.warn("Missing required fields for creating a service");
            return res.status(400).json({
                error: "Name, base_price, and duration_mins are required fields",
            });
        }

        // Begin transaction
        const transaction = await sequelize.transaction();

        try {
            // Check if service name already exists for this artist (case-insensitive)
            const existingService = await Service.findOne({
                where: {
                    artist_id: artistId,
                    name: sequelize.where(
                        sequelize.fn("LOWER", sequelize.col("name")),
                        Op.eq,
                        name.toLowerCase()
                    ),
                },
                transaction,
            });

            if (existingService) {
                await transaction.rollback();
                logger.warn(
                    `Duplicate service "${name}" attempted for artist ${artistId}`
                );
                return res.status(409).json({
                    error: `You already have service with the name "${name}".`,
                    timestamp: new Date().toISOString(),
                });
            }

            // Create the new service record
            const newService = await Service.create(
                {
                    artist_id: artistId,
                    name,
                    description,
                    base_price,
                    duration_mins,
                    active: 1,
                },
                { transaction }
            );

            await transaction.commit();

            // Invalidate related Redis cache
            const cacheKey = `artist:${artistId}:services`;
            await cache.del(cacheKey);

            logger.info(
                `Cache invalidated for ${cacheKey} after creating new service`
            );

            // Fetch all services sorted by name ASC
            const sortedServices = await Service.findAll({
                where: { artist_id: artistId },
                order: [["name", "ASC"]],
            });

            // Return success response
            logger.info(
                `New service "${name}" created for artist ${artistId}`,
                {
                    serviceId: newService.id,
                }
            );

            return res.status(201).json({
                message: "Service created successfully",
                data: newService,
                services: sortedServices,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Database error during service creation");
            return res.status(500).json({
                error: "Failed to create service due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in createService");
        return res.status(500).json({
            error: "Something went wrong while creating service",
            details: err.message,
        });
    }
};

/**
 * @route   PUT /api/v1/artists/services/:serviceId
 * @desc    Update an existing service for a specific artist
 * @access  Protected (requires valid JWT)
 */
export const updateService = async (req, res) => {
    const artistId = req.user?.id;
    const { serviceId } = req.params;
    const { name, description, base_price, duration_mins, active } = req.body;

    try {
        if (!artistId || !serviceId) {
            logger.warn("Artist ID or Service ID missing in request params");
            return res
                .status(400)
                .json({ error: "Artist ID and Service ID are required" });
        }

        // Begin transaction
        const transaction = await sequelize.transaction();

        try {
            // Check if service exists for this artist
            const service = await Service.findOne({
                where: { id: serviceId, artist_id: artistId },
                transaction,
            });

            if (!service) {
                await transaction.rollback();
                logger.warn(
                    `No service found with ID ${serviceId} for artist ${artistId}`
                );
                return res.status(404).json({
                    message: "Service not found",
                    timestamp: new Date().toISOString(),
                });
            }

            // Update service fields
            const updateFields = {};
            if (name !== undefined) updateFields.name = name;
            if (description !== undefined)
                updateFields.description = description;
            if (base_price !== undefined) updateFields.base_price = base_price;
            if (duration_mins !== undefined)
                updateFields.duration_mins = duration_mins;
            if (active !== undefined) updateFields.active = active;

            await Service.update(updateFields, {
                where: { id: serviceId, artist_id: artistId },
                transaction,
            });

            await transaction.commit();

            // Invalidate cache (list + individual)
            const cacheKeys = [
                `artist:${artistId}`,
                `artist:${artistId}:services`,
                `artist:${artistId}:service:${serviceId}`,
            ];
            for (const key of cacheKeys) {
                await cache.del(key);
                logger.info(
                    `Cache invalidated for ${key} after service update`
                );
            }

            // Fetch updated record
            const updatedService = await Service.findOne({
                where: { id: serviceId, artist_id: artistId },
            });

            logger.info(`Service updated successfully for artist ${artistId}`, {
                serviceId: serviceId,
            });

            return res.status(200).json({
                message: "Service updated successfully",
                data: updatedService,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error while updating service");
            return res.status(500).json({
                error: "Failed to update service due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in updateService");
        return res.status(500).json({
            error: "Something went wrong while updating service",
            details: err.message,
        });
    }
};

/**
 * @route   DELETE /api/v1/artists/:artistId/services/:serviceId
 * @desc    Permanently delete a service belonging to a specific artist
 * @access  Protected (requires valid JWT)
 */
export const deleteService = async (req, res) => {
    const artistId = req.user?.id;
    const { serviceId } = req.params;

    try {
        if (!artistId || !serviceId) {
            logger.warn("Missing artistId or serviceId in delete request");
            return res
                .status(400)
                .json({ error: "Artist ID and Service ID are required" });
        }

        // Begin transaction
        const transaction = await sequelize.transaction();

        try {
            // Verify service exists
            const service = await Service.findOne({
                where: { id: serviceId, artist_id: artistId },
                transaction,
            });

            if (!service) {
                await transaction.rollback();
                logger.warn(
                    `Service not found with ID ${serviceId} for artist ${artistId}`
                );
                return res.status(404).json({
                    message: "Service not found",
                    timestamp: new Date().toISOString(),
                });
            }

            // Perform delete
            await Service.destroy({
                where: { id: serviceId, artist_id: artistId },
                transaction,
            });
            await transaction.commit();

            // Invalidate related Redis cache
            const cacheKeys = [
                `artist:${artistId}:services`,
                `artist:${artistId}:service:${serviceId}`,
            ];
            for (const key of cacheKeys) {
                await redis.del(key);
                logger.info(
                    `Cache invalidated for ${key} after service deletion`
                );
            }

            logger.info(
                `Service ID ${serviceId} deleted successfully for artist ${artistId}`
            );
            return res.status(200).json({
                message: "Service deleted successfully",
                deleted_service_id: serviceId,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error while deleting service");
            return res.status(500).json({
                error: "Failed to delete service due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in deleteService");
        return res.status(500).json({
            error: "Something went wrong while deleting service",
            details: err.message,
        });
    }
};
