import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Resolve directory for ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env file from project root
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

// Helper to validate required env variables
const required = (key, fallback = undefined) => {
    const value = process.env[key];
    if (value === undefined && fallback === undefined) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value ?? fallback;
};

const boolean = (value, fallback = false) => {
    if (value === undefined) return fallback;
    return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
};

// Centralized environment configuration
export const env = {
    // App
    ENVIRONMENT: process.env.ENVIRONMENT || "development",
    HOST: process.env.HOST || "127.0.0.1",
    PORT: parseInt(process.env.PORT || "4001", 10),
    APP_NAME: process.env.APP_NAME || "GlamSync",
    BASE_URL: process.env.BASE_URL || "http://localhost:4001",
    FRONTEND_URL: process.env.FRONTEND_URL || process.env.APP_URL || "",

    // Database
    DB_HOST: required("DB_HOST"),
    DB_PORT: parseInt(process.env.DB_PORT || "3306", 10),
    DB_USER: required("DB_USER"),
    DB_PASS: process.env.DB_PASS || "",
    DB_NAME: required("DB_NAME"),
    DB_DIALECT: process.env.DB_DIALECT || "mysql",
    DB_LOGGING: process.env.DB_LOGGING === "true",
    DB_TIMEZONE: process.env.DB_TIMEZONE || "+05:30",

    DB_POOL: {
        MAX: parseInt(process.env.DB_POOL_MAX || "10", 10),
        MIN: parseInt(process.env.DB_POOL_MIN || "0", 10),
        ACQUIRE: parseInt(process.env.DB_POOL_ACQUIRE || "30000", 10),
        IDLE: parseInt(process.env.DB_POOL_IDLE || "10000", 10),
        LOG_INTERVAL: parseInt(process.env.DB_POOL_LOG_INTERVAL || "30000", 10),
    },

    // Redis
    REDIS_HOST: required("REDIS_HOST"),
    REDIS_PORT: parseInt(process.env.REDIS_PORT || "6379", 10),
    REDIS_USERNAME: process.env.REDIS_USERNAME || "",
    REDIS_PASSWORD: process.env.REDIS_PASSWORD || "",
    REDIS_TLS: boolean(
        process.env.REDIS_TLS,
        (process.env.REDIS_HOST || "").includes("upstash.io"),
    ),

    // JWT
    JWT_SECRET: required("JWT_SECRET"),
    JWT_EXPIRES: process.env.JWT_EXPIRES || "1d",

    // Google OAuth
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "",
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || "",
    GOOGLE_REDIRECT_URI: process.env.GOOGLE_REDIRECT_URI || "",

    // Logging
    LOG_LEVEL: process.env.LOG_LEVEL || "info",

    EMAIL_QUEUE: process.env.EMAIL_QUEUE || "email.send",
    MAX_RETRIES: process.env.MAX_RETRIES || 5,
    RETRY_DELAY_MS: process.env.RETRY_DELAY_MS || 30000,

    // Email (SMTP)
    SMTP: {
        HOST: process.env.SMTP_HOST || "",
        PORT: parseInt(process.env.SMTP_PORT || "587", 10),
        USER: process.env.SMTP_USER || "",
        PASS: process.env.SMTP_PASS || "",
        FROM_EMAIL: process.env.FROM_EMAIL || "",
        FROM_NAME: process.env.FROM_NAME || "",
    },

    // File Storage / CDN
    STORAGE: {
        BUCKET_URL: process.env.STORAGE_BUCKET_URL || "",
        ACCESS_KEY: process.env.STORAGE_ACCESS_KEY || "",
        SECRET_KEY: process.env.STORAGE_SECRET_KEY || "",

        S3_ENDPOINT: process.env.S3_ENDPOINT || "",
        S3_BUCKET: process.env.S3_BUCKET || "",
        S3_ACCESS_KEY_ID: process.env.S3_ACCESS_KEY_ID || "",
        S3_SECRET_ACCESS_KEY: process.env.S3_SECRET_ACCESS_KEY || "",
        S3_REGION: process.env.S3_REGION || "",
        S3_URL: process.env.S3_URL || "",
    },
};

export default env;
