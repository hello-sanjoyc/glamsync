import { DateTime } from "luxon";
import { sequelize } from "../config/db.js";
import { Plan } from "../models/Plan.js";
import { Subscription } from "../models/Subscription.js";
import { SubscriptionHistory } from "../models/SubscriptionHistory.js";
import { UsageTracking } from "../models/UsageTracking.js";
import { toUTC } from "../utils/timezone.js";

/**
 * Upgrade an artist's subscription to a higher plan.
 * - Validates target plan and prevents downgrades or same-plan upgrades.
 * - Starts a fresh cycle immediately on the new plan.
 * - Logs the change in SubscriptionHistory and clears prior-cycle usage.
 */
export async function upgradeSubscription(
    artist,
    targetPlanId,
    billingCycleInput
) {
    const artistId = artist.id;
    const tz = artist.timezone || "Asia/Kolkata";

    const [currentSub, targetPlan] = await Promise.all([
        Subscription.findOne({
            where: { artist_id: artistId },
            include: [{ model: Plan, as: "plan" }],
            order: [["created_at", "DESC"]],
        }),
        Plan.findByPk(targetPlanId),
    ]);

    if (!currentSub) {
        return { error: true, message: "No active subscription found" };
    }

    if (!targetPlan) {
        return { error: true, message: "Invalid target plan selected" };
    }

    const currentPlan = currentSub.plan;
    const billing_cycle = billingCycleInput || currentSub.billing_cycle;

    if (!["monthly", "yearly"].includes(billing_cycle)) {
        return { error: true, message: "Invalid billing cycle" };
    }

    // Prevent upgrading to same plan
    if (currentSub.plan_id === targetPlanId) {
        return { error: true, message: "You are already on this plan" };
    }

    // Prevent downgrades by comparing prices for the chosen billing cycle
    const currentPrice =
        billing_cycle === "yearly"
            ? Number(currentPlan?.price_yearly ?? 0)
            : Number(currentPlan?.price_monthly ?? 0);
    const targetPrice =
        billing_cycle === "yearly"
            ? Number(targetPlan.price_yearly ?? 0)
            : Number(targetPlan.price_monthly ?? 0);

    if (targetPrice <= currentPrice) {
        return {
            error: true,
            message: "Downgrades are not allowed. Please choose a higher plan.",
        };
    }

    const now = DateTime.now().setZone(tz).startOf("second");
    const nextEnd =
        billing_cycle === "yearly"
            ? now.plus({ years: 1 }).minus({ seconds: 1 })
            : now.plus({ months: 1 }).minus({ seconds: 1 });

    const t = await sequelize.transaction();

    try {
        // Clear usage for the previous cycle
        await UsageTracking.destroy({
            where: {
                artist_id: artistId,
                cycle_start_date: currentSub.cycle_start_date,
                cycle_end_date: currentSub.cycle_end_date,
            },
            transaction: t,
        });

        // Apply new plan + cycle immediately
        await currentSub.update(
            {
                plan_id: targetPlanId,
                billing_cycle,
                renewal_status: "active",
                is_active: 1,
                plan_start_date: toUTC(now),
                cycle_start_date: toUTC(now),
                cycle_end_date: toUTC(nextEnd),
            },
            { transaction: t }
        );

        // Log upgrade in history
        await SubscriptionHistory.create(
            {
                artist_id: artistId,
                subscription_id: currentSub.id,
                plan_id: targetPlanId,
                billing_cycle,
                original_start_date:
                    currentSub.original_start_date || toUTC(now),
                plan_start_date: currentSub.plan_start_date,
                cycle_start_date: currentSub.cycle_start_date,
                cycle_end_date: currentSub.cycle_end_date,
                renewal_status: "active",
                is_active: 1,
            },
            { transaction: t }
        );

        await t.commit();

        const updated = await Subscription.findByPk(currentSub.id, {
            include: [{ model: Plan, as: "plan" }],
        });

        return {
            error: false,
            message: "Plan upgraded successfully",
            subscription: updated,
        };
    } catch (err) {
        await t.rollback();
        console.error("upgradeSubscription failed:", err);
        return {
            error: true,
            message: "Failed to upgrade subscription",
            details: err.message,
        };
    }
}
