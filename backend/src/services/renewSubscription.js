import { DateTime } from "luxon";
import { sequelize } from "../config/db.js";
import { Plan } from "../models/Plan.js";
import { Subscription } from "../models/Subscription.js";
import { SubscriptionHistory } from "../models/SubscriptionHistory.js";
import { UsageTracking } from "../models/UsageTracking.js";
import { fromDB, toUTC } from "../utils/timezone.js";

/**
 * Renew the artist's subscription.
 * - Adds a new entry to SubscriptionHistory for every renewal.
 * - Updates the current Subscription row with the latest cycle dates.
 */
export async function renewSubscription(artist, billingCycleInput = null) {
    const artistId = artist.id;
    const tz = artist.timezone || "Asia/Kolkata";

    const subscription = await Subscription.findOne({
        where: { artist_id: artistId },
        include: [{ model: Plan, as: "plan" }],
        order: [["created_at", "DESC"]],
    });

    if (!subscription) {
        return { error: true, message: "No subscription found to renew" };
    }

    const previousStatus = subscription.renewal_status;
    const billing_cycle =
        billingCycleInput || subscription.billing_cycle || "monthly";

    if (!["monthly", "yearly"].includes(billing_cycle)) {
        return { error: true, message: "Invalid billing cycle" };
    }
    const oldStartUTC = subscription.cycle_start_date;
    const oldEndUTC = subscription.cycle_end_date;

    const now = DateTime.now().setZone(tz).startOf("second");
    const currentCycleEnd = fromDB(subscription.cycle_end_date, tz);

    if (!currentCycleEnd) {
        return { error: true, message: "Invalid subscription cycle end date" };
    }

    let nextCycleStart;
    if (previousStatus === "trial") {
        // Trial → Paid: start immediately
        nextCycleStart = now;
    } else if (now <= currentCycleEnd) {
        // Paid renewal before expiry: start right after current cycle end
        nextCycleStart = currentCycleEnd.plus({ seconds: 1 });
    } else {
        // Paid renewal after expiry: start now
        nextCycleStart = now;
    }

    const nextEnd =
        billing_cycle === "yearly"
            ? nextCycleStart.plus({ years: 1 }).minus({ seconds: 1 })
            : nextCycleStart.plus({ months: 1 }).minus({ seconds: 1 });

    const nextCycleStartUTC = toUTC(nextCycleStart);
    const nextCycleEndUTC = toUTC(nextEnd);

    const t = await sequelize.transaction();

    try {
        // Reset usage only when the prior cycle is finished (or trial converts)
        if (previousStatus === "trial" || now > currentCycleEnd) {
            await UsageTracking.destroy({
                where: {
                    artist_id: artistId,
                    cycle_start_date: oldStartUTC,
                    cycle_end_date: oldEndUTC,
                },
                transaction: t,
            });
        }

        // Update current subscription with the new cycle window
        await subscription.update(
            {
                renewal_status: "active",
                is_active: 1,
                billing_cycle,
                cycle_start_date: nextCycleStartUTC,
                cycle_end_date: nextCycleEndUTC,
            },
            { transaction: t }
        );

        // Log the new cycle in history
        await SubscriptionHistory.create(
            {
                artist_id: artistId,
                subscription_id: subscription.id,
                plan_id: subscription.plan_id,
                billing_cycle,
                original_start_date:
                    subscription.original_start_date || nextCycleStartUTC,
                plan_start_date:
                    previousStatus === "trial"
                        ? nextCycleStartUTC
                        : subscription.plan_start_date,
                cycle_start_date: nextCycleStartUTC,
                cycle_end_date: nextCycleEndUTC,
                renewal_status: "active",
                is_active: 1,
            },
            { transaction: t }
        );

        await t.commit();

        const mode = previousStatus === "trial" ? "trial_to_paid" : "renewed";

        const message =
            mode === "trial_to_paid"
                ? "Trial converted to paid plan"
                : "Subscription renewed successfully";

        return {
            error: false,
            message,
            subscription,
            mode,
        };
    } catch (err) {
        await t.rollback();
        console.error("renewSubscription failed:", err);
        return {
            error: true,
            message: "Failed to renew subscription.",
            details: err.message,
        };
    }
}
