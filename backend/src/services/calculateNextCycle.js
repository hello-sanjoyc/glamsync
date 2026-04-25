// services/calculateNextCycle.js

import { DateTime } from "luxon";
import { normalizeCycleStart, normalizeCycleEnd } from "../utils/timezone.js";

/**
 * Calculates the next billing cycle start and end dates
 * using Luxon and artist timezone.
 *
 * @param {string} billing_cycle - "monthly" | "yearly" | "weekly"
 * @param {string} anchorDateStr - "YYYY-MM-DD HH:mm:ss" from DB
 * @param {string} timezone - e.g. "Asia/Kolkata"
 *
 * @returns {Object} { start(DateTime), end(DateTime) }
 */
export function calculateNextCycle(billing_cycle, anchorDateStr, timezone) {
    if (!["monthly", "yearly", "weekly"].includes(billing_cycle)) {
        throw new Error("Invalid billing cycle passed to calculateNextCycle()");
    }

    // Convert DB value → Luxon DateTime in artist timezone
    const anchor = DateTime.fromSQL(anchorDateStr, { zone: timezone });
    if (!anchor.isValid) throw new Error("Invalid anchor date provided");

    // Normalize cycle start → 00:00:01 local time
    const start = normalizeCycleStart(anchor.toFormat("yyyy-LL-dd"), timezone);

    let end;

    if (billing_cycle === "monthly") {
        end = start.plus({ months: 1 }).minus({ seconds: 1 });
    } else if (billing_cycle === "yearly") {
        end = start.plus({ years: 1 }).minus({ seconds: 1 });
    } else if (billing_cycle === "weekly") {
        end = start.plus({ weeks: 1 }).minus({ seconds: 1 });
    }

    // Ensure end-of-day normalization (23:59:59)
    end = normalizeCycleEnd(end.toFormat("yyyy-LL-dd"), timezone);

    return { start, end };
}
