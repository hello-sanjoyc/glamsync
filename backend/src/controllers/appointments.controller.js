import { sequelize } from "../config/db.js";
import { Op } from "sequelize";
import { redis, deleteKeysByPattern } from "../config/redis.js";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { Client } from "../models/Client.js";
import { Appointment } from "../models/Appointment.js";
import { AppointmentService } from "../models/AppointmentService.js";
import { AppointmentAddon } from "../models/AppointmentAddon.js";
import { Payment } from "../models/Payment.js";
import { Invoice } from "../models/Invoice.js";
import { Subscription } from "../models/Subscription.js";
import { Plan } from "../models/Plan.js";
import { Artist } from "../models/Artist.js";
import { addEventToGoogleCalendar } from "../services/googleCalendarService.js";

import { DateTime } from "luxon";
import {
    nowInTZ,
    fromDB,
    toUTC,
    parsePayloadToUTC,
    localToUTC,
} from "../utils/timezone.js";

/**
 * Parse a datetime string in artist's timezone.
 * Supported:
 *  - "YYYY-MM-DD"
 *  - "YYYY-MM-DD HH:mm"
 *  - ISO fallback
 */
function parseLocalDateTime(input, timezone) {
    if (!input) return null;
    const s = String(input).trim();
    let dt;

    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
        dt = DateTime.fromFormat(s, "yyyy-LL-dd", { zone: timezone });
    } else if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(s)) {
        dt = DateTime.fromFormat(s, "yyyy-LL-dd HH:mm", { zone: timezone });
    } else {
        dt = DateTime.fromISO(s, { zone: timezone });
    }

    if (!dt.isValid) {
        throw new Error(`Invalid date/time format: ${input}`);
    }
    return dt;
}

/**
 * @route   GET /api/v1/artists/:artistId/appointments
 * @desc    Fetch all appointments for an artist (supports optional filters)
 * @access  Protected
 */
export const getAppointmentsByArtist = async (req, res) => {
    const artistId = req.user?.id;
    const tz = req.user?.timezone || "Asia/Kolkata";

    const {
        status,
        payment_status,
        from,
        to,
        page = 1,
        search = "",
    } = req.query;

    const limit = 10;
    const offset = (Number(page) - 1) * limit;

    const cacheKey = `artist:${artistId}:appointments:status:${
        status || "all"
    }:pay:${payment_status || "all"}:page:${page}:search:${search || ""}:from:${
        from || "null"
    }:to:${to || "null"}`;

    try {
        if (!artistId) {
            logger.warn("Artist ID missing in request");
            return res.status(400).json({ error: "Artist ID is required" });
        }

        const cached = await redis.get(cacheKey);
        if (cached) {
            logger.info(`Cache hit for appointments of artist ${artistId}`);
            return res.status(200).json(JSON.parse(cached));
        }

        const transaction = await sequelize.transaction();

        try {
            const where = { artist_id: artistId };

            if (payment_status) {
                where.payment_status = payment_status;
            }

            const startAtCond = {};
            const nowTZ = nowInTZ(tz);

            // from/to filter in artist timezone
            if (from && to) {
                const fromTZ = parseLocalDateTime(from, tz).startOf("day");
                const toTZ = parseLocalDateTime(to, tz).endOf("day");

                startAtCond[Op.between] = [toUTC(fromTZ), toUTC(toTZ)];
            }

            // status-specific logic
            if (status === "upcoming") {
                where.status = { [Op.in]: ["pending", "scheduled"] };
                // upcoming means start_at >= now (in artist TZ)
                startAtCond[Op.gte] = toUTC(nowTZ);
            } else if (status === "completed") {
                where.status = "completed";
            } else if (status) {
                where.status = status;
            }

            if (Object.keys(startAtCond).length > 0) {
                where.start_at = startAtCond;
            }

            if (search) {
                where[Op.or] = [
                    { notes: { [Op.like]: `%${search}%` } },
                    { "$client.name$": { [Op.like]: `%${search}%` } },
                    { "$client.email$": { [Op.like]: `%${search}%` } },
                    { "$client.phone$": { [Op.like]: `%${search}%` } },
                ];
            }

            let orderClause = [["start_at", "DESC"]];
            if (status === "upcoming") orderClause = [["start_at", "ASC"]];
            if (status === "completed") orderClause = [["start_at", "DESC"]];

            const { rows, count } = await Appointment.findAndCountAll({
                where,
                include: [
                    { model: AppointmentService, as: "services" },
                    { model: AppointmentAddon, as: "addons" },
                    {
                        model: Client,
                        as: "client",
                        attributes: [
                            "id",
                            "name",
                            "email",
                            "phone",
                            "gender",
                            "dob",
                            "profile",
                            "city",
                        ],
                        required: false,
                    },
                ],
                order: orderClause,
                limit,
                offset,
                distinct: true,
                subQuery: false,
                transaction,
            });

            await transaction.commit();

            const appointmentsWithTZ = rows.map((appt) => {
                const json = appt.toJSON();

                if (json.start_at)
                    json.start_at = fromDB(json.start_at, tz).toISO();
                if (json.end_at) json.end_at = fromDB(json.end_at, tz).toISO();

                if (json.client) {
                    if (json.client.profile) {
                        const p = json.client.profile;
                        json.client.profile = /^https?:\/\//i.test(p)
                            ? p
                            : `${
                                  process.env.STORAGE_BUCKET_URL ||
                                  env.STORAGE.BUCKET_URL
                              }${p}`;
                    } else {
                        json.client.profile = null;
                    }
                }

                return json;
            });

            const responsePayload = {
                message: "Appointments fetched successfully",
                count: appointmentsWithTZ.length,
                totalRecords: count,
                totalPages: Math.ceil(count / limit),
                currentPage: Number(page),
                data: appointmentsWithTZ,
                timestamp: nowTZ.toISO(),
            };

            await redis.setEx(cacheKey, 300, JSON.stringify(responsePayload));

            logger.info(
                `Fetched ${appointmentsWithTZ.length} appointments for artist ${artistId} (page ${page})`
            );

            return res.status(200).json(responsePayload);
        } catch (err) {
            await transaction.rollback();
            logger.error("Database error fetching appointments:", err);
            return res.status(500).json({
                error: "Failed to fetch appointments",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in getAppointmentsByArtist:", err);
        return res.status(500).json({
            error: "Something went wrong while fetching appointments",
            details: err.message,
        });
    }
};

/**
 * @route   GET /api/v1/artists/:artistId/appointments/:appointmentId
 * @desc    Fetch a single appointment with its services and addons
 * @access  Protected
 */
export const getAppointmentById = async (req, res) => {
    const artistId = req.user?.id;
    const tz = req.user?.timezone || "Asia/Kolkata";
    const { appointmentId } = req.params;
    const cacheKey = `artist:${artistId}:appointment:${appointmentId}`;

    try {
        if (!artistId || !appointmentId) {
            return res.status(400).json({
                error: "Artist ID and Appointment ID are required",
            });
        }

        const cached = await redis.get(cacheKey);
        if (cached) {
            logger.info(`Cache hit → appointment ${appointmentId}`);
            return res.status(200).json(JSON.parse(cached));
        }

        const transaction = await sequelize.transaction();

        try {
            const appointment = await Appointment.findOne({
                where: { id: appointmentId, artist_id: artistId },
                include: [
                    { model: AppointmentService, as: "services" },
                    { model: AppointmentAddon, as: "addons" },
                    { model: Invoice, as: "invoice" },
                    { model: Payment, as: "payments" },
                    {
                        model: Client,
                        as: "client",
                        attributes: [
                            "id",
                            "name",
                            "email",
                            "phone",
                            "gender",
                            "dob",
                            "profile",
                            "city",
                        ],
                        required: false,
                    },
                ],
                transaction,
            });

            await transaction.commit();

            if (!appointment) {
                return res.status(404).json({
                    message: "Appointment not found",
                    timestamp: nowInTZ(tz).toISO(),
                });
            }

            const appt = appointment.toJSON();

            // --------------------------------------------------
            // Convert primary appointment datetimes (UTC → TZ)
            // --------------------------------------------------
            appt.start_at = appt.start_at
                ? fromDB(appt.start_at, tz).toISO()
                : null;

            appt.end_at = appt.end_at ? fromDB(appt.end_at, tz).toISO() : null;

            appt.created_at = appt.created_at
                ? fromDB(appt.created_at, tz).toISO()
                : null;

            appt.updated_at = appt.updated_at
                ? fromDB(appt.updated_at, tz).toISO()
                : null;

            // --------------------------------------------------
            // Convert invoice timestamps if exists
            // --------------------------------------------------
            if (appt.invoice) {
                const inv = appt.invoice;

                inv.issued_at = inv.issued_at
                    ? fromDB(inv.issued_at, tz).toISO()
                    : null;

                inv.due_at = inv.due_at ? fromDB(inv.due_at, tz).toISO() : null;

                inv.created_at = inv.created_at
                    ? fromDB(inv.created_at, tz).toISO()
                    : null;

                inv.updated_at = inv.updated_at
                    ? fromDB(inv.updated_at, tz).toISO()
                    : null;
            }

            // --------------------------------------------------
            // Convert all payment date fields
            // --------------------------------------------------
            if (appt.payments?.length) {
                appt.payments = appt.payments.map((p) => ({
                    ...p,
                    payment_date: p.payment_date
                        ? fromDB(p.payment_date, tz).toISO()
                        : null,
                    payment_ref_date: p.payment_ref_date
                        ? fromDB(p.payment_ref_date, tz).toISO()
                        : null,
                    created_at: p.created_at
                        ? fromDB(p.created_at, tz).toISO()
                        : null,
                }));
            }

            // --------------------------------------------------
            // Fix client profile URL
            // --------------------------------------------------
            if (appt.client) {
                if (appt.client.profile) {
                    const raw = appt.client.profile;
                    appt.client.profile = /^https?:\/\//i.test(raw)
                        ? raw
                        : `${
                              process.env.STORAGE_BUCKET_URL ||
                              env.STORAGE.BUCKET_URL
                          }${raw}`;
                } else {
                    appt.client.profile = null;
                }
            }

            // --------------------------------------------------
            // Cache it (5 minutes)
            // --------------------------------------------------
            await redis.setEx(cacheKey, 300, JSON.stringify(appt));

            return res.status(200).json({
                message: "Appointment fetched successfully",
                data: appt,
                timestamp: nowInTZ(tz).toISO(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("DB error fetching appointment:", err);
            return res.status(500).json({
                error: "Failed to fetch appointment",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in getAppointmentById:", err);
        return res.status(500).json({
            error: "Something went wrong",
            details: err.message,
        });
    }
};

/**
 * @route   GET /api/v1/artists/appointments/clients/:clientId?month=YYYY-MM
 * @desc    Fetch all appointments for a client within a given month
 * @access  Protected
 */
export const getClientAppointmentsByMonth = async (req, res) => {
    const artistId = req.user?.id;
    const tz = req.user?.timezone || "Asia/Kolkata";
    const { clientId } = req.params;
    const { month } = req.query; // expected "YYYY-MM"

    try {
        if (!artistId || !clientId) {
            return res
                .status(400)
                .json({ error: "Artist ID and Client ID are required" });
        }

        if (!month || !/^\d{4}-\d{2}$/.test(month)) {
            return res.status(400).json({
                error: "Query param month is required in YYYY-MM format",
            });
        }

        const monthStartTZ = parseLocalDateTime(`${month}-01`, tz).startOf(
            "month"
        );
        const monthEndTZ = monthStartTZ.plus({ months: 1 });

        const startUTC = toUTC(monthStartTZ);
        const endUTC = toUTC(monthEndTZ);

        const cacheKey = `artist:${artistId}:client:${clientId}:appointments:${month}`;

        const cached = await redis.get(cacheKey);
        if (cached) {
            logger.info(
                `Cache hit for client ${clientId} appointment month ${month}`
            );
            return res.status(200).json(JSON.parse(cached));
        }

        const transaction = await sequelize.transaction();

        try {
            const appointments = await Appointment.findAll({
                where: {
                    artist_id: artistId,
                    client_id: clientId,
                    start_at: { [Op.gte]: startUTC, [Op.lt]: endUTC },
                },
                include: [
                    { model: AppointmentService, as: "services" },
                    { model: AppointmentAddon, as: "addons" },
                ],
                order: [["start_at", "ASC"]],
                transaction,
            });

            await transaction.commit();

            const data = appointments.map((appt) => {
                const json = appt.toJSON();
                if (json.start_at)
                    json.start_at = fromDB(json.start_at, tz).toISO();
                if (json.end_at) json.end_at = fromDB(json.end_at, tz).toISO();
                return json;
            });

            const payload = {
                message: "Client appointments fetched successfully",
                count: data.length,
                month,
                data,
                timestamp: nowInTZ(tz).toISO(),
            };

            await redis.setEx(cacheKey, 300, JSON.stringify(payload));

            return res.status(200).json(payload);
        } catch (err) {
            await transaction.rollback();
            logger.error(
                "Database error in getClientAppointmentsByMonth:",
                err
            );
            return res.status(500).json({
                error: "Failed to fetch client appointments",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in getClientAppointmentsByMonth:", err);
        return res.status(500).json({
            error: "Something went wrong",
            details: err.message,
        });
    }
};

/**
 * @route   POST /api/v1/artists/:artistId/appointments
 * @desc    Create a new appointment with optional services/addons
 * @access  Protected
 */
export const createAppointment = async (req, res) => {
    const artistId = req.user?.id;
    const tz = req.user?.timezone || "Asia/Kolkata";

    const {
        client_id,
        start_at,
        end_at,
        address_line,
        city,
        state,
        postal_code,
        notes,
        services = [],
        addons = [],
    } = req.body;

    try {
        if (!artistId || !start_at || !end_at) {
            return res.status(400).json({
                error: "artistId, start_at and end_at are required",
            });
        }

        const startUTC = localToUTC(start_at, tz);
        const endUTC = localToUTC(end_at, tz);

        const transaction = await sequelize.transaction();

        try {
            const servicesSubtotal = Array.isArray(services)
                ? services.reduce(
                      (sum, s) => sum + Number(s.price ?? s.rate ?? 0),
                      0
                  )
                : 0;

            const addonsSubtotal = Array.isArray(addons)
                ? addons.reduce(
                      (sum, a) => sum + Number(a.price ?? a.rate ?? 0),
                      0
                  )
                : 0;

            const subtotal = Number(
                (servicesSubtotal + addonsSubtotal).toFixed(2)
            );
            const tax_percent = Number(req.user?.tax_percent ?? 0);
            const tax_amt = Number(((subtotal * tax_percent) / 100).toFixed(2));
            const total = Number((subtotal + tax_amt).toFixed(2));

            const newAppointment = await Appointment.create(
                {
                    artist_id: artistId,
                    client_id,
                    start_at: startUTC,
                    end_at: endUTC,
                    address: address_line,
                    city,
                    state,
                    postal_code,
                    notes,
                    original_amt: subtotal,
                    taxable_amt: subtotal,
                    tax_percent,
                    tax_amt,
                    total,
                    source: "artist",
                    status: "pending",
                    payment_status: "unpaid",
                },
                { transaction }
            );

            if (Array.isArray(services) && services.length > 0) {
                for (const s of services) {
                    await AppointmentService.create(
                        {
                            appointment_id: newAppointment.id,
                            service_id: s.service_id,
                            name_snapshot: s.name,
                            price_snapshot: s.price,
                            duration_mins_snapshot: s.duration_mins,
                        },
                        { transaction }
                    );
                }
            }

            if (Array.isArray(addons) && addons.length > 0) {
                for (const a of addons) {
                    await AppointmentAddon.create(
                        {
                            appointment_id: newAppointment.id,
                            addon_id: a.addon_id,
                            name_snapshot: a.name,
                            price_snapshot: a.price,
                            duration_mins_snapshot: a.duration_mins,
                        },
                        { transaction }
                    );
                }
            }

            await transaction.commit();

            // Invalidate relevant caches
            await Promise.all([
                deleteKeysByPattern(
                    `artist:${artistId}:appointments:status:*`
                ),
                client_id
                    ? deleteKeysByPattern(
                          `artist:${artistId}:client:${client_id}:appointments:*`
                      )
                    : null,
            ]);

            const apptJson = newAppointment.toJSON();
            const startTZ = fromDB(startUTC, tz);
            const endTZ = fromDB(endUTC, tz);
            apptJson.start_at = startTZ ? startTZ.toISO() : null;
            apptJson.end_at = endTZ ? endTZ.toISO() : null;
            apptJson.notes = notes;

            logger.info(`Appointment created for artist ${artistId}`);

            // Push to Google Calendar if enabled and connected
            try {
                const [artistRecord, subscription] = await Promise.all([
                    Artist.findByPk(artistId, {
                        attributes: ["id", "google_calendar_token"],
                    }),
                    Subscription.findOne({
                        where: { artist_id: artistId },
                        order: [["created_at", "DESC"]],
                        include: [{ model: Plan, as: "plan" }],
                    }),
                ]);

                await addEventToGoogleCalendar({
                    artist: artistRecord,
                    plan: subscription?.plan,
                    appointment: apptJson,
                    timezone: tz,
                });
            } catch (calendarErr) {
                logger.error(
                    `Google Calendar sync skipped for appointment ${apptJson.id}`,
                    calendarErr
                );
            }

            return res.status(201).json({
                message: "Appointment created successfully",
                data: apptJson,
                timestamp: nowInTZ(tz).toISO(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error(
                "Database transaction error in createAppointment:",
                err
            );
            return res.status(500).json({
                error: "Failed to create appointment",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in createAppointment:", err);
        return res.status(500).json({
            error: "Something went wrong while creating appointment",
            details: err.message,
        });
    }
};

/**
 * @route   PUT /api/v1/artists/:artistId/appointments/:appointmentId
 * @desc    Update an existing appointment details
 * @access  Protected
 */
export const updateAppointment = async (req, res) => {
    const { artistId, appointmentId } = req.params;
    const tz = req.user?.timezone || "Asia/Kolkata";

    const updates = { ...req.body };

    try {
        const transaction = await sequelize.transaction();

        try {
            const appointment = await Appointment.findOne({
                where: { id: appointmentId, artist_id: artistId },
                transaction,
            });

            if (!appointment) {
                await transaction.rollback();
                return res
                    .status(404)
                    .json({ message: "Appointment not found" });
            }

            if (updates.start_at) {
                const startTZ = parseLocalDateTime(updates.start_at, tz);
                updates.start_at = toUTC(startTZ);
            }

            if (updates.end_at) {
                const endTZ = parseLocalDateTime(updates.end_at, tz);
                updates.end_at = toUTC(endTZ);
            }

            await appointment.update(updates, { transaction });
            await transaction.commit();

            await redis.del(`artist:${artistId}:appointments:all`);
            await redis.del(`artist:${artistId}:appointment:${appointmentId}`);

            const json = appointment.toJSON();
            if (json.start_at)
                json.start_at = fromDB(json.start_at, tz).toISO();
            if (json.end_at) json.end_at = fromDB(json.end_at, tz).toISO();

            return res.status(200).json({
                message: "Appointment updated successfully",
                data: json,
                timestamp: nowInTZ(tz).toISO(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Error updating appointment:", err);
            return res.status(500).json({
                error: "Failed to update appointment",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in updateAppointment:", err);
        return res.status(500).json({
            error: "Something went wrong",
            details: err.message,
        });
    }
};

/**
 * @route   DELETE /api/v1/artists/:artistId/appointments/:appointmentId
 * @desc    Delete (cancel) an appointment
 * @access  Protected
 */
export const deleteAppointment = async (req, res) => {
    const { artistId, appointmentId } = req.params;
    const tz = req.user?.timezone || "Asia/Kolkata";

    try {
        const transaction = await sequelize.transaction();

        try {
            const appointment = await Appointment.findOne({
                where: { id: appointmentId, artist_id: artistId },
                transaction,
            });

            if (!appointment) {
                await transaction.rollback();
                return res
                    .status(404)
                    .json({ message: "Appointment not found" });
            }

            await Appointment.destroy({
                where: { id: appointmentId, artist_id: artistId },
                transaction,
            });

            await transaction.commit();

            await redis.del(`artist:${artistId}:appointments:all`);
            await redis.del(`artist:${artistId}:appointment:${appointmentId}`);

            return res.status(200).json({
                message: "Appointment deleted successfully",
                deleted_appointment_id: appointmentId,
                timestamp: nowInTZ(tz).toISO(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Error deleting appointment:", err);
            return res.status(500).json({
                error: "Failed to delete appointment",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in deleteAppointment:", err);
        return res.status(500).json({
            error: "Something went wrong",
            details: err.message,
        });
    }
};

/**
 * @route   PATCH /api/v1/artists/:artistId/appointments/:appointmentId/status
 * @desc    Update appointment status (pending/scheduled/completed/cancelled)
 * @access  Protected
 */
export const updateAppointmentStatus = async (req, res) => {
    const { artistId, appointmentId } = req.params;
    const tz = req.user?.timezone || "Asia/Kolkata";
    const { status } = req.body;

    try {
        if (!status) {
            return res.status(400).json({ error: "Status field is required" });
        }

        const transaction = await sequelize.transaction();

        try {
            const appointment = await Appointment.findOne({
                where: { id: appointmentId, artist_id: artistId },
                transaction,
            });

            if (!appointment) {
                await transaction.rollback();
                return res
                    .status(404)
                    .json({ message: "Appointment not found" });
            }

            appointment.status = status;
            await appointment.save({ transaction });
            await transaction.commit();

            await redis.del(`artist:${artistId}:appointments:all`);
            await redis.del(`artist:${artistId}:appointment:${appointmentId}`);

            const json = appointment.toJSON();
            if (json.start_at)
                json.start_at = fromDB(json.start_at, tz).toISO();
            if (json.end_at) json.end_at = fromDB(json.end_at, tz).toISO();

            return res.status(200).json({
                message: "Appointment status updated successfully",
                data: json,
                timestamp: nowInTZ(tz).toISO(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Error updating appointment status:", err);
            return res.status(500).json({
                error: "Failed to update status",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in updateAppointmentStatus:", err);
        return res.status(500).json({
            error: "Something went wrong",
            details: err.message,
        });
    }
};

/**
 * @route   PATCH /api/v1/artists/:artistId/appointments/:appointmentId/payment
 * @desc    Update payment status (unpaid/partial/paid)
 * @access  Protected
 */
export const updatePaymentStatus = async (req, res) => {
    const { artistId, appointmentId } = req.params;
    const tz = req.user?.timezone || "Asia/Kolkata";
    const { payment_status } = req.body;

    try {
        if (!payment_status) {
            return res.status(400).json({
                error: "payment_status field is required",
            });
        }

        const transaction = await sequelize.transaction();

        try {
            const appointment = await Appointment.findOne({
                where: { id: appointmentId, artist_id: artistId },
                transaction,
            });

            if (!appointment) {
                await transaction.rollback();
                return res
                    .status(404)
                    .json({ message: "Appointment not found" });
            }

            appointment.payment_status = payment_status;
            await appointment.save({ transaction });
            await transaction.commit();

            await redis.del(`artist:${artistId}:appointments:all`);
            await redis.del(`artist:${artistId}:appointment:${appointmentId}`);

            const json = appointment.toJSON();
            if (json.start_at)
                json.start_at = fromDB(json.start_at, tz).toISO();
            if (json.end_at) json.end_at = fromDB(json.end_at, tz).toISO();

            return res.status(200).json({
                message: "Payment status updated successfully",
                data: json,
                timestamp: nowInTZ(tz).toISO(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Error updating payment status:", err);
            return res.status(500).json({
                error: "Failed to update payment status",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in updatePaymentStatus:", err);
        return res.status(500).json({
            error: "Something went wrong",
            details: err.message,
        });
    }
};
