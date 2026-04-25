// services/incrementUsage.js

import { UsageTracking } from "../models/UsageTracking.js";
import { Subscription } from "../models/Subscription.js";
import { DateTime } from "luxon";

/**
 * Increments usage for an artist during the current subscription.
 *
 * IMPORTANT:
 * - subscription is already validated in middleware
 * - subscription is already auto-renewed if expired
 * - we simply increment usage for this subscriptionId
 *
 * @param {number} artistId
 * @param {string} usageType
 * @param {number} subscriptionId
 */
export async function incrementUsage(artistId, usageType, subscriptionId) {
    if (!subscriptionId) {
        console.warn("incrementUsage skipped: Missing subscriptionId");
        return;
    }

    const subscription = await Subscription.findByPk(subscriptionId);
    if (!subscription) {
        console.warn(
            `incrementUsage skipped: Subscription ${subscriptionId} not found`
        );
        return;
    }

    // Find or create usage row for this subscription + usage type
    const [row] = await UsageTracking.findOrCreate({
        where: {
            artist_id: artistId,
            subscription_id: subscriptionId,
            usage_type: usageType,
        },
        defaults: {
            usage_count: 0,
            cycle_start_date: subscription.cycle_start_date,
            cycle_end_date: subscription.cycle_end_date,
            created_at: DateTime.utc().toISO(),
            updated_at: DateTime.utc().toISO(),
        },
    });

    // Atomic increment
    await row.increment("usage_count");

    // Update timestamp
    await row.update({
        cycle_start_date: subscription.cycle_start_date,
        cycle_end_date: subscription.cycle_end_date,
        updated_at: DateTime.utc().toISO(),
    });
}
