// middleware/checkSubscriptionActive.js

import { Subscription } from "../models/Subscription.js";
import { Artist } from "../models/Artist.js";

import { nowInTZ, fromDB } from "../utils/timezone.js";
import { renewSubscription } from "../services/renewSubscription.js";

export async function checkSubscriptionActive(req, res, next) {
    try {
        const artistId = req.user?.id;

        if (!artistId) {
            return res.status(401).json({
                error: true,
                message: "Unauthorized: Artist ID not found.",
            });
        }

        // Load artist + subscription
        const artist = await Artist.findByPk(artistId, {
            include: [
                {
                    model: Subscription,
                    as: "subscription",
                    where: {
                        is_active: 1,
                    },
                    required: false,
                },
            ],
        });

        if (!artist || !artist.subscription) {
            return res.status(403).json({
                error: true,
                message:
                    "No active subscription found. Please purchase a plan.",
            });
        }

        const tz = artist.timezone;
        const subscription = artist.subscription;

        const now = nowInTZ(tz);
        const cycleEnd = fromDB(subscription.cycle_end_date, tz);

        // If expired, trigger renewal attempt
        if (now > cycleEnd) {
            await renewSubscription(artist);

            // Reload after potential renewal
            await artist.reload({ include: ["subscription"] });

            const updatedSub = artist.subscription;
            const updatedCycleEnd = fromDB(updatedSub.cycle_end_date, tz);

            // If even after renewal it's expired → block
            if (now > updatedCycleEnd) {
                return res.status(403).json({
                    error: true,
                    expired: true,
                    message:
                        "Your subscription has expired. Please renew your plan.",
                });
            }
        }

        next();
    } catch (err) {
        console.error("Error in checkSubscriptionActive:", err);
        return res.status(500).json({
            error: true,
            message: "Failed to verify subscription status.",
        });
    }
}
