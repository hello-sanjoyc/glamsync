import { sequelize } from "../config/db.js";
import { Op } from "sequelize";
import { cache } from "../config/redis.js";
import { logger } from "../config/logger.js";
import { Enquiry } from "../models/Enquiry.js";
import { Service } from "../models/Service.js";

import { parseLocalDate, toUTC, fromDB, nowInTZ } from "../utils/timezone.js";

/* ============================================================
   Format desired_at for frontend (ISO string in local TZ)
============================================================ */
const serializeEnquiry = (enquiry, tz) => {
    if (!enquiry) return enquiry;

    const json =
        typeof enquiry.toJSON === "function"
            ? enquiry.toJSON()
            : { ...enquiry };

    return {
        ...json,
        desired_at: json.desired_at
            ? fromDB(json.desired_at, tz).toISO()
            : null,
        created_at: json.created_at
            ? fromDB(json.created_at, tz).toISO()
            : null,
        updated_at: json.updated_at
            ? fromDB(json.updated_at, tz).toISO()
            : null,
    };
};

/* ============================================================
   GET ENQUIRIES — TIMEZONE-SAFE
============================================================ */
export const getEnquiriesByArtist = async (req, res) => {
    const artistId = req.user?.id;
    const tz = req.user.timezone;

    const {
        status,
        from,
        to,
        page = 1,
        limit: limitQuery,
        search = "",
    } = req.query || {};

    if (!artistId) {
        return res.status(401).json({ error: "Authentication required" });
    }

    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    const limitRaw = parseInt(limitQuery, 10);
    const limit = Number.isFinite(limitRaw)
        ? Math.min(Math.max(limitRaw, 1), 50)
        : 10;
    const offset = (currentPage - 1) * limit;

    const searchTerm = search.trim();
    const allowedStatuses = ["pending", "converted", "rejected"];
    const normalizedStatus =
        allowedStatuses.includes(String(status).toLowerCase()) &&
        String(status).toLowerCase();

    /* DATE RANGE (LOCAL → UTC) */
    let fromUTC = null,
        toUTCVal = null;

    if (from) {
        const dt = parseLocalDate(from, tz).startOf("day");
        if (!dt.isValid)
            return res.status(400).json({ error: "Invalid from date" });
        fromUTC = toUTC(dt);
    }

    if (to) {
        const dt = parseLocalDate(to, tz).endOf("day");
        if (!dt.isValid)
            return res.status(400).json({ error: "Invalid to date" });
        toUTCVal = toUTC(dt);
    }

    /* CACHE KEY */
    const cacheKey = [
        `artist:${artistId}`,
        "enquiries",
        `status:${normalizedStatus || "all"}`,
        `from:${from || "any"}`,
        `to:${to || "any"}`,
        `page:${currentPage}`,
        `limit:${limit}`,
        `search:${searchTerm || "none"}`,
        `tz:${tz}`,
    ].join(":");

    const cached = await cache.get(cacheKey);
    if (cached) {
        logger.info(`Cache hit for enquiries of artist ${artistId}`);
        return res.status(200).json(JSON.parse(cached));
    }

    try {
        const transaction = await sequelize.transaction();

        const where = { artist_id: artistId };

        if (normalizedStatus) where.status = normalizedStatus;

        if (fromUTC || toUTCVal) {
            where.desired_at = {};
            if (fromUTC) where.desired_at[Op.gte] = fromUTC;
            if (toUTCVal) where.desired_at[Op.lte] = toUTCVal;
        }

        if (searchTerm) {
            where[Op.or] = [
                { name: { [Op.like]: `%${searchTerm}%` } },
                { email: { [Op.like]: `%${searchTerm}%` } },
                { phone: { [Op.like]: `%${searchTerm}%` } },
                { notes: { [Op.like]: `%${searchTerm}%` } },
            ];
        }

        const { rows, count } = await Enquiry.findAndCountAll({
            where,
            order: [["created_at", "DESC"]],
            limit,
            offset,
            transaction,
        });

        /* Load related services */
        const serviceIds = [
            ...new Set(rows.map((e) => e.service_id).filter(Boolean)),
        ];

        let servicesMap = new Map();
        if (serviceIds.length) {
            const services = await Service.findAll({
                where: {
                    id: { [Op.in]: serviceIds },
                    artist_id: artistId,
                },
                attributes: ["id", "name", "base_price", "duration_mins"],
                transaction,
            });

            services.forEach((s) => {
                const js = s.toJSON();
                servicesMap.set(s.id, {
                    ...js,
                    base_price: Number(js.base_price),
                });
            });
        }

        await transaction.commit();

        /* Final Payload */
        const data = rows.map((enq) => {
            const serialized = serializeEnquiry(enq, tz);
            const service = servicesMap.get(serialized.service_id) || null;
            return {
                ...serialized,
                service_name: serialized.service_name || service?.name || null,
                service,
            };
        });

        const response = {
            message: data.length
                ? "Enquiries fetched successfully"
                : "No enquiries found",
            count: data.length,
            totalRecords: count,
            totalPages: Math.ceil(count / limit),
            currentPage,
            data,
            timestamp: nowInTZ(tz).toISO(),
        };

        await cache.set(cacheKey, JSON.stringify(response), 300);

        return res.status(200).json(response);
    } catch (err) {
        logger.error("Error fetching enquiries", err);
        return res.status(500).json({
            error: "Failed to fetch enquiries",
            details: err.message,
        });
    }
};

/* ============================================================
   CREATE ENQUIRY — TIMEZONE-SAFE
============================================================ */
export const createEnquiry = async (req, res) => {
    const artistId = req.user?.id;
    const tz = req.user.timezone;

    const { name, email, phone, service_id, desired_at, notes } = req.body;

    if (!artistId) {
        return res.status(401).json({ error: "Authentication required" });
    }

    if (!name || !email || !phone || !service_id || !desired_at) {
        return res.status(400).json({
            error: "Required fields missing: name, email, phone, service_id, desired_at",
        });
    }

    /* Convert desired_at from frontend TZ → UTC */
    const desired = parseLocalDate(desired_at, tz);
    if (!desired.isValid) {
        return res.status(400).json({ error: "Invalid desired_at datetime" });
    }
    const desiredUTC = toUTC(desired);

    try {
        const transaction = await sequelize.transaction();

        /* Ensure service belongs to artist */
        const service = await Service.findOne({
            where: { id: service_id, artist_id: artistId },
            transaction,
        });

        if (!service) {
            await transaction.rollback();
            return res.status(404).json({
                error: "Selected service not found for this artist",
            });
        }

        const newEnquiry = await Enquiry.create(
            {
                artist_id: artistId,
                name: name.trim(),
                email: email.trim(),
                phone: phone.trim(),
                service_id,
                desired_at: desiredUTC.toJSDate(), // stored in UTC
                notes,
                status: "pending",
            },
            { transaction }
        );

        await transaction.commit();

        await cache.del(`artist:${artistId}:enquiries`);

        return res.status(201).json({
            message: "Enquiry created successfully",
            data: serializeEnquiry(newEnquiry, tz),
            timestamp: nowInTZ(tz).toISO(),
        });
    } catch (err) {
        logger.error("Error creating enquiry", err);
        return res.status(500).json({
            error: "Failed to create enquiry",
            details: err.message,
        });
    }
};
