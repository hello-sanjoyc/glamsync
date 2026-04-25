// services/convertTrialToPaid.js

import { Subscription } from "../models/Subscription.js";
import { nowInTZ, toUTC } from "../utils/timezone.js";

import { calculateNextCycle } from "./calculateNextCycle.js";

/**
 * Converts an artist's trial subscription into a paid subscription.
 * Always uses artist timezone for cycle math.
 */
export async function convertTrialToPaid(artist, transaction) {
    const subscription = await Subscription.findOne({
        where: {
            artist_id: artist.id,
            is_active: true,
            renewal_status: "trial",
        },
    });

    if (!subscription) {
        return {
            success: false,
            message: "No active trial subscription found.",
        };
    }

    const tz = artist.timezone;

    // Paid cycle begins NOW (localized)
    const now = nowInTZ(tz);

    // Prepare anchor as SQL format string
    const anchorStr = now.toFormat("yyyy-LL-dd HH:mm:ss");

    // Calculate the FIRST paid cycle (next cycle after trial)
    const { start, end } = calculateNextCycle(
        subscription.billing_cycle,
        anchorStr,
        tz
    );

    // Update subscription
    await subscription.update(
        {
            renewal_status: "active",
            plan_start_date: toUTC(now),
            cycle_start_date: toUTC(start),
            cycle_end_date: toUTC(end),
        },
        { transaction }
    );

    return {
        success: true,
        message: "Trial converted to paid subscription.",
        subscription,
    };
}
