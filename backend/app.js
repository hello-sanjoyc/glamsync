import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import helmet from "helmet";
import compression from "compression";
import { fileURLToPath } from "url";
import { startSubscriptionExpiryCron } from "./src/cron/subscriptionExpiryChecker.js";
import { startSubscriptionActivationCron } from "./src/cron/subscriptionActivationCron.js";
import { startGoogleOAuthTokenRefreshCron } from "./src/cron/googleOAuthTokenRefresh.js";
import { initRedis } from "./src/config/redis.js";
import { logger } from "./src/config/logger.js";
import routes from "./src/routes/index.js";
import {
    notFoundHandler,
    errorHandler,
} from "./src/middleware/errorHandler.js";

dotenv.config();
const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

//start the cron
startSubscriptionExpiryCron();
startSubscriptionActivationCron();
startGoogleOAuthTokenRefreshCron();

// Middlewares
app.use("/upload", express.static(path.join(__dirname, "upload")));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(helmet());
app.use(compression());

// Static & Views
app.use(express.static("public"));
app.set("views", path.join(__dirname, "src", "views"));
app.set("view engine", "ejs");

// Routes
app.use(routes);

// Handle 404
app.use(notFoundHandler);

// Global Error Handler (must be last)
app.use(errorHandler);

// Initialize Redis (DB handled in index.js)
initRedis()
    .then(() => logger.info("Redis initialized successfully"))
    .catch((err) => logger.error("Redis initialization failed:", err));

// Export app
export default app;
