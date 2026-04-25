// services/checkUsageLimit.js

import { fromDB, nowInTZ } from "../utils/timezone.js";

/**
 * Check if a usage action is allowed under the user's subscription.
 *
 * @param {Object} subscription - Subscription instance (with Plan included)
 * @param {Object} artist - Artist instance (must contain timezone)
 * @param {number} usageCount - Current cycle usage count for this usage type
 * @param {string} usageType - Type of usage being evaluated
 *
 * @returns {Object} { allowed: boolean, reason?: string }
 */
export function checkUsageLimit(subscription, artist, usageCount, usageType) {
    const tz = artist.timezone;

    const now = nowInTZ(tz);
    const cycleEnd = fromDB(subscription.cycle_end_date, tz);

    // Check if subscription expired
    if (now > cycleEnd) {
        return {
            allowed: false,
            reason: "Subscription expired",
        };
    }

    // Extract plan feature limit
    const plan = subscription.plan;
    if (!plan) {
        return {
            allowed: false,
            reason: "Plan not found",
        };
    }
    let limit = null;

    switch (usageType) {
        case "services":
            limit = plan.max_services;
            break;

        case "bookings":
            limit = plan.max_bookings_month;
            break;

        case "posts":
            limit = plan.max_posts_month;
            break;

        case "sms":
            limit = plan.max_sms_month;
            break;

        case "invoices":
            limit = plan.max_invoices_month;
            break;

        default:
            limit = null; // unlimited
    }

    // nlimited → always allowed
    if (!limit && limit !== 0) {
        return { allowed: true };
    }

    // Enforce limit
    if (usageCount >= limit) {
        return {
            allowed: false,
            reason: "Usage limit reached for " + usageType,
        };
    }

    // Allowed
    return {
        allowed: true,
    };
}
