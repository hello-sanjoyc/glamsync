import cron from "node-cron";
import { Op } from "sequelize";
import oauth2Client from "../config/googleOAuthClient.js";
import { Artist } from "../models/Artist.js";
import { logger } from "../config/logger.js";

/**
 * Refreshes stored Google OAuth tokens for artists every hour.
 * Keeps Calendar integration alive by rotating access tokens using refresh_token.
 */
export function startGoogleOAuthTokenRefreshCron() {
    cron.schedule("0 * * * *", async () => {
        try {
            const artists = await Artist.findAll({
                where: {
                    google_calendar_token: { [Op.ne]: null },
                },
                attributes: ["id", "google_calendar_token"],
            });

            if (!artists.length) {
                logger.info("Google token refresh: no artists to refresh.");
                return;
            }

            for (const artist of artists) {
                try {
                    const tokens = JSON.parse(
                        artist.google_calendar_token || "{}"
                    );
                    if (!tokens?.refresh_token) {
                        logger.warn(
                            `Google token refresh: missing refresh_token for artist ${artist.id}`
                        );
                        continue;
                    }

                    oauth2Client.setCredentials(tokens);
                    const { credentials } = await oauth2Client.refreshAccessToken();

                    const updatedTokens = {
                        ...tokens,
                        ...credentials,
                        refresh_token:
                            credentials.refresh_token || tokens.refresh_token,
                    };

                    await Artist.update(
                        {
                            google_calendar_token:
                                JSON.stringify(updatedTokens),
                        },
                        { where: { id: artist.id } }
                    );
                } catch (err) {
                    logger.error(
                        `Google token refresh failed for artist ${artist.id}:`,
                        err
                    );
                }
            }

            logger.info("Google token refresh cron run completed.");
        } catch (err) {
            logger.error("Google token refresh cron error:", err);
        }
    });

    logger.info("Google token refresh cron started (hourly).");
}
