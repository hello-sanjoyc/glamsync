// utils/timezone.js
import { DateTime } from "luxon";

export function nowInTZ(tz = "Asia/Kolkata") {
    return DateTime.now().setZone(tz);
}

export function localTime(tz = "Asia/Kolkata") {
    return DateTime.now().setZone(tz).toFormat("HH:mm:ss");
}

export function fromDB(input, tz = "Asia/Kolkata") {
    if (!input) return null;

    let dt;

    // Already JS Date
    if (input instanceof Date) {
        dt = DateTime.fromJSDate(input, { zone: "utc" });
    }
    // ISO string returned by Sequelize
    else if (typeof input === "string" && input.includes("T")) {
        dt = DateTime.fromISO(input, { zone: "utc" });
    }
    // SQL datetime with or without milliseconds
    else if (typeof input === "string") {
        dt = DateTime.fromFormat(input, "yyyy-LL-dd HH:mm:ss", { zone: "utc" });

        // Retry with milliseconds
        if (!dt.isValid) {
            dt = DateTime.fromFormat(input, "yyyy-LL-dd HH:mm:ss.SSS", {
                zone: "utc",
            });
        }
    }

    if (!dt || !dt.isValid) {
        console.error("fromDB(): INVALID INPUT →", input, dt?.invalidReason);
        return null;
    }

    return dt.setZone(tz);
}

export function toUTC(dt) {
    return dt.toUTC().toFormat("yyyy-LL-dd HH:mm:ss");
}

export function localToUTC(input, tz = "Asia/Kolkata") {
    if (!input) return null;

    let local;

    // Already a JS Date
    if (input instanceof Date) {
        local = DateTime.fromJSDate(input, { zone: tz });
    } else if (typeof input === "string") {
        const s = input.trim();

        // ISO-like: 2025-12-20T15:00:00 or 2025-12-20T15:00
        if (s.includes("T")) {
            local = DateTime.fromISO(s, { zone: tz });
        } else {
            // SQL-like: 2025-12-20 15:00:00
            local = DateTime.fromSQL(s, { zone: tz });
        }
    } else {
        throw new Error("Unsupported datetime input: " + String(input));
    }

    if (!local || !local.isValid) {
        console.error("localToUTC invalid input:", input, local?.invalidReason);
        throw new Error("Invalid local datetime: " + input);
    }

    // Store as UTC `YYYY-MM-DD HH:mm:ss`
    return local.setZone("utc").toFormat("yyyy-LL-dd HH:mm:ss");
}

export function parsePayloadToUTC(input) {
    if (!input) throw new Error("Missing date/time value");
    const value = String(input).trim();

    // Try ISO first (respects embedded offsets/Z)
    let dt = DateTime.fromISO(value);

    // Fallback to common SQL format (assumed UTC)
    if (!dt.isValid) {
        dt = DateTime.fromFormat(value, "yyyy-LL-dd HH:mm:ss", {
            zone: "utc",
        });
    }

    if (!dt.isValid) {
        throw new Error(`Invalid date/time format: ${input}`);
    }

    return dt.toUTC();
}

export function parseLocalDate(dateStr, tz = "Asia/Kolkata") {
    return DateTime.fromISO(dateStr, { zone: tz }).startOf("day");
}

export function normalizeCycleStart(dateStr, tz = "Asia/Kolkata") {
    return DateTime.fromSQL(dateStr, { zone: tz })
        .startOf("day")
        .plus({ seconds: 1 });
}

export function normalizeCycleEnd(dateStr, tz = "Asia/Kolkata") {
    return DateTime.fromSQL(dateStr, { zone: tz }).endOf("day");
}

export function formatForDB(dt) {
    return dt.toUTC().toFormat("yyyy-LL-dd HH:mm:ss");
}

export function formatReadableDate(
    input,
    tz = "Asia/Kolkata",
    format = "dd-MMM-yyyy"
) {
    if (!input) return null;

    let dt;

    if (typeof input === "string") {
        // Replace space with T to make it ISO
        const iso = input.replace(" ", "T") + "Z"; // <- Force UTC

        dt = DateTime.fromISO(iso);
    } else if (input instanceof Date) {
        dt = DateTime.fromJSDate(input, { zone: "utc" });
    } else {
        return null;
    }

    if (!dt.isValid) {
        console.error("Invalid date input:", input, dt.invalidReason);
        return null;
    }

    return dt.setZone("Asia/Kolkata").toFormat(format);
}

export function calculateNextCycle(
    startDateTZ,
    billingCycle,
    tz = "Asia/Kolkata"
) {
    let start = DateTime.fromISO(startDateTZ.toISO(), { zone: tz });

    let nextStart =
        billingCycle === "monthly"
            ? start.plus({ months: 1 })
            : start.plus({ years: 1 });

    // End = nextStart - 1 second
    const nextEnd = nextStart.minus({ seconds: 1 });

    return { start: nextStart, end: nextEnd };
}

export function formatIsoDate(
    isoString,
    format = "dd-MMM-yyyy",
    timezone = "UTC"
) {
    if (!isoString) return "";

    try {
        return DateTime.fromISO(isoString, { zone: timezone }).toFormat(format);
    } catch (err) {
        console.error("Error formatting date:", err);
        return "";
    }
}

export function formatMySQLDate(
    input,
    { timezone = "UTC", withTime = false, locale = "en-IN" } = {}
) {
    if (!input) return "";

    const dt = DateTime.fromSQL(input, { zone: timezone });
    if (!dt.isValid) return "";

    return dt.toLocaleString(
        withTime ? DateTime.DATETIME_MED_WITH_SECONDS : DateTime.DATE_MED,
        { locale }
    );
}
