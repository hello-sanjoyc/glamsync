import "dotenv/config";
import app from "./app.js";
import { env } from "./src/config/env.js";
import { logger } from "./src/config/logger.js";
import { connectDB, sequelize } from "./src/config/db.js";
import * as models from "./src/models/index.js"; // ensures all models + associations are loaded
import { startEmailConsumer } from "./src/config/consumer.js";
import { setupEmailQueues } from "./src/config/producer.js";

const HOST = env.HOST || "127.0.0.1";
const PORT = Number(env.PORT || 4001);

const startServer = async () => {
    try {
        logger.info(`Starting ${env.APP_NAME} in ${env.ENVIRONMENT} mode...`);

        // Connect to DB
        await connectDB();

        // Sync all models (recommended for dev; avoid alter:true in prod)
        await sequelize.sync({ alter: false });
        logger.info("All Sequelize models synchronized successfully.");

        // Initialize BullMQ email pipeline
        try {
            await setupEmailQueues();
            await startEmailConsumer();
            logger.info("Email queue ready and consumer started.");
        } catch (queueErr) {
            logger.error(
                `Failed to initialize email queue: ${queueErr.message}`,
            );
        }

        // Start Express server
        app.listen(PORT, HOST, () => {
            logger.info(`Server is running on http://${HOST}:${PORT}`);
        });
    } catch (err) {
        logger.error(`Failed to start server: ${err.message}`);
        process.exit(1);
    }
};

startServer();
