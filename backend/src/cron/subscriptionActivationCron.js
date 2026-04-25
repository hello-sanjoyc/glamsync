import cron from "node-cron";
import { sequelize } from "../config/db.js";
import { logger } from "../config/logger.js";

/**
 * Ensures only the latest subscription per artist remains active.
 * Runs periodically to normalize `is_active` flags.
 */
export function startSubscriptionActivationCron() {
    cron.schedule("*/30 * * * *", async () => {
        try {
            await sequelize.query(
                `
                UPDATE subscriptions s
                JOIN (
                    SELECT artist_id, MAX(id) AS latest_id
                    FROM subscriptions
                    GROUP BY artist_id
                ) latest ON latest.artist_id = s.artist_id
                SET s.is_active = CASE WHEN s.id = latest.latest_id THEN 1 ELSE 0 END
                `
            );

            logger.info(
                "Activation Cron: normalized active subscription entries."
            );
        } catch (err) {
            logger.error("Activation Cron error:", err);
        }
    });

    logger.info("Activation Cron started (every 30 minutes)");
}
