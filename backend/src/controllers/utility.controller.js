import os from "os";
import process from "process";
import { sequelize } from "../config/db.js";
import { cache } from "../config/redis.js";
import { logger } from "../config/logger.js";
import { Plan, PlanFeature } from "../models/index.js";

//flush cache
export const flushCache = async (req, res) => {
    await cache.flush();
    res.status(200).json({ error: false, message: "All cache flushed" });
};

/**
 * GET /api/v1/utility/ping
 * Simple ping endpoint
 */
export const pingCheck = async (req, res) => {
    res.json({
        message: "pong",
        timestamp: new Date().toISOString(),
    });
};

/**
 * GET /api/v1/utility/stats/system
 * Get Node process, OS, and DB pool stats
 */
export const systemStats = async (req, res) => {
    try {
        const [rows] = await sequelize.query(
            'SHOW STATUS LIKE "Threads_connected";'
        );
        const dbConnections = rows?.[0]?.Value || 0;

        const stats = {
            uptime_seconds: process.uptime(),
            memory_usage: process.memoryUsage(),
            cpu_load: os.loadavg(),
            platform: os.platform(),
            node_version: process.version,
            active_db_connections: Number(dbConnections),
            timestamp: new Date().toISOString(),
        };

        res.json(stats);
    } catch (err) {
        logger.error("Error getting system stats");
        res.status(500).json({
            error: "Failed to retrieve system stats",
            details: err.message,
        });
    }
};

/**
 * GET /api/v1/utility/countries
 * Get list of countries
 */
export const getCountries = async (req, res) => {
    const cacheKey = "countries:list";

    try {
        // Check Redis Cache first
        const cachedData = await cache.get(cacheKey);
        if (cachedData) {
            const countries = JSON.parse(cachedData);
            logger.info(
                `Cache hit for countries:list (host: ${os.hostname()})`
            );
            return res.status(200).json({
                source: "cache",
                count: countries.length,
                data: countries,
                timestamp: new Date().toISOString(),
            });
        }

        // Fetch from Database using Sequelize Query
        const [countries] = await sequelize.query(
            "SELECT country_code, country_name FROM countries ORDER BY country_name ASC;"
        );

        if (!countries || countries.length === 0) {
            logger.warn("No countries found in database");
            return res.status(404).json({
                message: "No countries found",
                data: [],
                timestamp: new Date().toISOString(),
            });
        }

        // Cache the data in Redis for 24 hours
        //await cache.setEx(cacheKey, 86400, JSON.stringify(countries)); // 86400 = 24h
        await cache.set(cacheKey, JSON.stringify(countries), 86400); // 86400 = 24h

        // Log system info
        logger.info(
            `Countries fetched from DB and cached successfully (rows: ${
                countries.length
            }, pid: ${process.pid}, host: ${os.hostname()})`
        );

        // 5Send Response
        return res.status(200).json({
            source: "database",
            count: countries.length,
            data: countries,
            timestamp: new Date().toISOString(),
        });
    } catch (err) {
        logger.error(`Error fetching countries: ${err.message}`, {
            stack: err.stack,
        });
        return res.status(500).json({
            message: "Failed to fetch countries",
            details: err.message,
            timestamp: new Date().toISOString(),
        });
    }
};

/**
 * GET /api/v1/utility/countries/timezones
 * Get timezones by country code
 */
export const getTimezonesByCountry = async (req, res) => {
    const { country_code } = req.params;
    if (!country_code) {
        return res.status(400).json({
            message: "country_code query parameter is required",
            timestamp: new Date().toISOString(),
        });
    }
    try {
        const [timezones] = await sequelize.query(
            "SELECT zone_name FROM timezones WHERE country_code = :country_code ORDER BY zone_name ASC;",
            {
                replacements: { country_code: country_code.toUpperCase() },
            }
        );
        if (!timezones || timezones.length === 0) {
            logger.warn(`No timezones found for country code: ${country_code}`);
            return res.status(404).json({
                message: `No timezones found for country code: ${country_code}`,
                data: [],
                timestamp: new Date().toISOString(),
            });
        }
        return res.status(200).json({
            country_code: country_code.toUpperCase(),
            count: timezones.length,
            data: timezones,
            timestamp: new Date().toISOString(),
        });
    } catch (err) {
        logger.error(
            `Error fetching timezones for country code ${country_code}: ${err.message}`,
            { stack: err.stack }
        );
        return res.status(500).json({
            message: "Failed to fetch timezones",
            details: err.message,
            timestamp: new Date().toISOString(),
        });
    }
};

/**
 * GET /api/v1/utility/plan-features
 * Returns plans with their feature list grouped by plan
 */
export const getPlanFeaturesByPlan = async (req, res) => {
    try {
        const plans = await Plan.findAll({
            attributes: [
                "id",
                "name",
                "currency",
                "price_monthly",
                "price_yearly",
                "sort_order",
                "is_active",
            ],
            where: { is_active: true },
            include: [
                {
                    model: PlanFeature,
                    attributes: [
                        "id",
                        "feature_name",
                        "feature_value",
                        "sort_order",
                    ],
                    where: { is_active: true },
                    separate: true,
                    order: [["sort_order", "ASC"]],
                },
            ],
            order: [["sort_order", "ASC"]],
        });

        const data = plans.map((plan) => ({
            id: plan.id,
            name: plan.name,
            currency: plan.currency,
            price_monthly: plan.price_monthly,
            price_yearly: plan.price_yearly,
            sort_order: plan.sort_order,
            is_active: plan.is_active,
            features: (plan.PlanFeatures || []).map((feature) => ({
                id: feature.id,
                name: feature.feature_name,
                value: feature.feature_value,
                sort_order: feature.sort_order,
            })),
        }));

        return res.status(200).json({
            count: data.length,
            data,
            timestamp: new Date().toISOString(),
        });
    } catch (err) {
        logger.error(`Error fetching plan features: ${err.message}`, {
            stack: err.stack,
        });
        return res.status(500).json({
            message: "Failed to fetch plan features",
            details: err.message,
            timestamp: new Date().toISOString(),
        });
    }
};
