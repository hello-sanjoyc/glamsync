// middleware/useUsageLimit.js

import { Subscription } from "../models/Subscription.js";
import { Artist } from "../models/Artist.js";
import { Plan } from "../models/Plan.js";
import { UsageTracking } from "../models/UsageTracking.js";

import { checkUsageLimit } from "../services/checkUsageLimit.js";
import { renewSubscription } from "../services/renewSubscription.js";
import { incrementUsage } from "../services/incrementUsage.js";

import { logger } from "../config/logger.js";
import { fromDB, nowInTZ } from "../utils/timezone.js";

export function useUsageLimit(actionType) {
    return async (req, res, next) => {
        try {
            const artistId = req.user?.id;
            if (!artistId) {
                return res.status(400).json({
                    error: true,
                    message: "Artist ID missing",
                });
            }

            // Load artist + subscription
            const artist = await Artist.findByPk(artistId, {
                include: [
                    {
                        model: Subscription,
                        as: "subscription",
                        where: {
                            is_active: true,
                        },
                        include: [{ model: Plan, as: "plan" }],
                        required: false,
                    },
                ],
            });

            if (!artist || !artist.subscription) {
                return res.status(403).json({
                    error: true,
                    message: "Subscription not found or inactive",
                });
            }

            /* const subscription = artist.subscription;

            // Auto-renew only if expired (timezone-safe)
            const now = nowInTZ(artist.timezone);
            const cycleEnd = fromDB(subscription.cycle_end_date, artist.timezone);

            if (cycleEnd && now > cycleEnd) {
                await renewSubscription(artist);
            }

            // Re-fetch subscription after renewal (if it renewed)
            await artist.reload({
                include: [
                    {
                        model: Subscription,
                        as: "subscription",
                        include: [{ model: Plan, as: "plan" }],
                    },
                ],
            }); */

            const currentSubscription = artist.subscription;

            // Count usage for THIS subscription ID only
            const result = await UsageTracking.findOne({
                attributes: ["usage_count"],
                where: {
                    artist_id: artistId,
                    subscription_id: currentSubscription.id,
                    usage_type: actionType,
                },
                raw: true,
            });

            // Check if allowed
            const validation = checkUsageLimit(
                currentSubscription,
                artist,
                result?.result.usage_count || 0,
                actionType
            );

            if (!validation.allowed) {
                return res.status(403).json({
                    error: true,
                    message: validation.reason,
                });
            }

            // Let controller run
            next();

            // After response is finished
            res.on("finish", async () => {
                try {
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        await incrementUsage(
                            artistId,
                            actionType,
                            currentSubscription.id
                        );
                    }
                } catch (err) {
                    logger.error("Error incrementing usage:", err);
                }
            });
        } catch (err) {
            logger.error("Usage limit middleware error:", err);
            return res.status(500).json({
                error: true,
                message: "Internal error in usage limit check",
            });
        }
    };
}
