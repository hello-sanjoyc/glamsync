// cron/subscriptionExpiryCron.js

import cron from "node-cron";
import { Op } from "sequelize";
import { Subscription } from "../models/Subscription.js";
import { Artist } from "../models/Artist.js";
import { Plan } from "../models/Plan.js";
import { logger } from "../config/logger.js";
import { nowInTZ, fromDB } from "../utils/timezone.js";

import { sendPlanExpiredEmail } from "../services/emailService.js";

export function startSubscriptionExpiryCron() {
    cron.schedule("*/15 * * * *", async () => {
        try {
            const subs = await Subscription.findAll({
                where: {
                    is_active: 1,
                    renewal_status: { [Op.in]: ["trial", "active"] },
                },
                include: [
                    {
                        model: Artist,
                        attributes: ["name", "email", "timezone"],
                    },
                    { model: Plan, as: "plan", attributes: ["name"] },
                ],
            });

            if (!subs.length) {
                logger.info("Expiry Cron: No subscriptions to evaluate.");
                return;
            }

            for (const sub of subs) {
                const tz = sub.Artist.timezone || "UTC";

                const now = nowInTZ(tz);
                const cycleEnd = fromDB(sub.cycle_end_date, tz);

                // Not expired → skip
                if (now <= cycleEnd) continue;

                // Already expired → skip to prevent duplicate emails
                if (sub.renewal_status === "expired" || sub.is_active === 0)
                    continue;

                // Mark expired
                sub.renewal_status = "expired";
                sub.is_active = 0;
                await sub.save();

                // --- send email ---
                try {
                    const artistName = sub.Artist?.name || "User";
                    const artistEmail = sub.Artist?.email;
                    const planName = sub.plan?.name || "your plan";
                    const cycleEndStr = cycleEnd.toFormat("dd LLL yyyy");

                    await sendPlanExpiredEmail({
                        artist: { name: artistName, email: artistEmail },
                        planName,
                        cycleEndStr,
                    });

                    logger.info(`Expiry Cron: Email sent to ${artistEmail}.`);
                } catch (emailErr) {
                    logger.error(
                        `Expiry Cron: Failed sending email to ${sub.Artist?.email}`,
                        emailErr
                    );
                }
            }
        } catch (err) {
            logger.error("Subscription Expiry Cron Error:", err);
        }
    });

    logger.info("Subscription expiry cron started (every 15 minutes)");
}
