import jwt from "jsonwebtoken";
import { cache } from "../config/redis.js";
import { Artist } from "../models/Artist.js";
import { logger } from "../config/logger.js";

/**
 * Auth Middleware (JWT + Redis Blacklist)
 *
 * - Validates Bearer token
 * - Checks Redis blacklist
 * - Loads artist into req.user (plain object)
 * - Enforces timezone fallback for missing data
 */
export const authMiddleware = async (req, res, next) => {
    try {
        const header = req.headers.authorization;

        if (!header || !header.startsWith("Bearer ")) {
            return res.status(401).json({
                error: true,
                message: "Authorization token missing or invalid",
            });
        }

        const token = header.split(" ")[1];

        // 🔐 Correct Blacklist Key
        const isBlacklisted = await cache.get(`blacklist_token:${token}`);
        if (isBlacklisted) {
            logger.warn(`Blocked blacklisted token`);
            return res.status(401).json({
                error: true,
                message: "Token has been revoked. Please log in again.",
            });
        }

        // 🔐 Verify Signature
        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (err) {
            return res.status(401).json({
                error: true,
                message: "Invalid or expired token",
            });
        }

        if (!decoded?.id) {
            return res.status(401).json({
                error: true,
                message: "Invalid token payload",
            });
        }

        // 🔐 Load Artist (PLAIN OBJECT)
        const artistRecord = await Artist.findByPk(decoded.id, {
            attributes: [
                "id",
                "name",
                "email",
                "isd_code",
                "phone",
                "brand_name",
                "logo_url",
                "timezone",
                "utc_offset",
                "tax_percent",
                "address_line1",
                "address_line2",
                "city",
                "state",
                "postal_code",
                "country",
                "created_at",
                "updated_at",
            ],
        });

        if (!artistRecord) {
            return res.status(404).json({
                error: true,
                message: "Artist not found",
            });
        }

        const artist = artistRecord.get({ plain: true });

        // 🔐 Guarantee timezone fallback
        artist.timezone = artist.timezone || "Asia/Kolkata";
        artist.utc_offset = artist.utc_offset || "+0530";

        // Attach to request
        req.user = artist;
        req.token = token;

        logger.info(`Authenticated: ${artist.email}`);

        next();
    } catch (err) {
        logger.error("Auth Middleware Error:", err);
        return res.status(401).json({
            error: true,
            message: "Authentication failed",
            details: err.message,
        });
    }
};

/**
 * Logout (BLACKLIST token)
 */
export const logout = async (req, res) => {
    try {
        const header = req.headers.authorization;

        if (!header || !header.startsWith("Bearer ")) {
            return res
                .status(400)
                .json({ error: "Authorization header missing" });
        }

        const token = header.split(" ")[1];
        const decoded = jwt.decode(token);

        if (!decoded?.exp) {
            return res.status(400).json({ error: "Invalid token" });
        }

        const ttl = decoded.exp - Math.floor(Date.now() / 1000);

        if (ttl > 0) {
            // 🔐 Correct blacklist prefix
            await cache.set(`blacklist_token:${token}`, "true", ttl);
            logger.info(`Token blacklisted for artist ID ${decoded.id}`);
        }

        res.status(200).json({
            message: "Logout successful. Token invalidated.",
            timestamp: new Date().toISOString(),
        });
    } catch (err) {
        logger.error("Logout Error:", err);
        return res.status(500).json({
            error: "Logout failed",
            details: err.message,
        });
    }
};
