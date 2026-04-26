import { createClient } from "redis";
import { logger } from "./logger.js";
import { env } from "./env.js";

let redisAvailable = false;

export const redis = createClient({
    socket: {
        host: env.REDIS_HOST,
        port: Number(env.REDIS_PORT),
        tls: env.REDIS_TLS,
        connectTimeout: 10000,
        keepAlive: 5000,
        reconnectStrategy: (retries) => {
            const delay = Math.min(retries * 100, 3000);
            logger.warn(
                `Redis reconnect attempt #${retries} (next in ${delay}ms)`,
            );
            return delay;
        },
    },
    username: env.REDIS_USERNAME || undefined,
    password: env.REDIS_PASSWORD || undefined,
});

// Event listeners
redis.on("connect", () => {
    logger.info(
        `Redis connected (${env.REDIS_HOST}:${env.REDIS_PORT}, tls=${env.REDIS_TLS})`,
    );
});

redis.on("ready", () => {
    redisAvailable = true;
    logger.info("Redis client ready for commands");
});

redis.on("end", () => {
    redisAvailable = false;
    logger.warn("Redis connection closed");
});

redis.on("reconnecting", () => {
    redisAvailable = false;
    logger.warn("Redis reconnecting...");
});

redis.on("error", (err) => {
    redisAvailable = false;
    logger.error(`Redis Error: ${err.message}`);
});

// Initialize Redis connection
export const initRedis = async () => {
    if (!redis.isOpen) {
        try {
            await redis.connect();
            logger.info("Redis initialized successfully");
        } catch (err) {
            redisAvailable = false;
            logger.error(`Redis connection failed: ${err.message}`);
            logger.warn("Continuing without Redis cache...");
        }
    }
};

// Safe cache wrapper functions
export const cache = {
    async get(key) {
        if (!redisAvailable) return null;
        try {
            return await redis.get(key);
        } catch (err) {
            logger.error(`Cache GET failed for key "${key}": ${err.message}`);
            return null;
        }
    },

    async set(key, value, ttlSeconds) {
        if (!redisAvailable) return;
        try {
            if (ttlSeconds) {
                await redis.setEx(key, ttlSeconds, value);
            } else {
                await redis.set(key, value);
            }
        } catch (err) {
            logger.error(`Cache SET failed for key "${key}": ${err.message}`);
        }
    },

    async del(key) {
        if (!redisAvailable) return;
        try {
            await redis.del(key);
        } catch (err) {
            logger.error(`Cache DEL failed for key "${key}": ${err.message}`);
        }
    },

    async flush() {
        if (!redisAvailable) return;
        try {
            await redis.flushAll();
        } catch (err) {
            logger.error(`Cache flush failed: ${err.message}`);
        }
    },
};

export const deleteKeysByPattern = async (pattern) => {
    if (!redisAvailable) return 0;

    let deleted = 0;
    const batch = [];

    try {
        for await (const key of redis.scanIterator({
            MATCH: pattern,
            COUNT: 100,
        })) {
            batch.push(key);

            if (batch.length >= 100) {
                deleted += await redis.del(batch);
                batch.length = 0;
            }
        }

        if (batch.length) {
            deleted += await redis.del(batch);
        }
    } catch (err) {
        logger.error(
            `Cache DEL pattern failed for "${pattern}": ${err.message}`,
        );
    }

    return deleted;
};

// Graceful shutdown
process.on("SIGINT", async () => {
    try {
        if (redis.isOpen) {
            await redis.quit();
            logger.info("Redis connection closed (graceful shutdown)");
        }
    } finally {
        process.exit(0);
    }
});
