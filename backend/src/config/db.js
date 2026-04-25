import { Sequelize, DataTypes } from "sequelize";
import { logger } from "./logger.js";
import { env } from "./env.js";

// Validate critical environment variables
if (!env.DB_USER || !env.DB_NAME) {
    throw new Error(
        "Missing required database credentials: DB_USER or DB_NAME"
    );
}

// Initialize Sequelize connection
export const sequelize = new Sequelize(env.DB_NAME, env.DB_USER, env.DB_PASS, {
    host: env.DB_HOST,
    port: env.DB_PORT,
    dialect: env.DB_DIALECT,
    timezone: env.DB_TIMEZONE,
    logging: env.DB_LOGGING ? (msg) => logger.debug(msg) : false,

    pool: {
        max: env.DB_POOL.MAX,
        min: env.DB_POOL.MIN,
        acquire: env.DB_POOL.ACQUIRE,
        idle: env.DB_POOL.IDLE,
    },

    dialectOptions: {
        useUTC: true,
        dateStrings: true,
        typeCast: true,
        connectTimeout: 10000, // ms
    },
});

// Test and maintain database connection
export const connectDB = async () => {
    try {
        await sequelize.authenticate();
        logger.info(
            `DB connected: ${env.DB_NAME}@${env.DB_HOST}:${env.DB_PORT} (pool min=${env.DB_POOL.MIN}, max=${env.DB_POOL.MAX})`
        );

        // Log active MySQL connections periodically
        const interval = setInterval(async () => {
            try {
                const [rows] = await sequelize.query(
                    'SHOW STATUS LIKE "Threads_connected";'
                );
                const connections = rows?.[0]?.Value || 0;
                logger.info(`Active MySQL connections: ${connections}`);
            } catch (err) {
                logger.warn(`Failed to fetch pool info: ${err.message}`);
            }
        }, env.DB_POOL.LOG_INTERVAL);

        // Graceful shutdown on process termination
        process.on("SIGINT", async () => {
            clearInterval(interval);
            await sequelize.close();
            logger.info("DB connection closed (graceful shutdown)");
            process.exit(0);
        });
    } catch (err) {
        logger.error(`DB Connection Error: ${err.message}`);
        process.exit(1);
    }
};
