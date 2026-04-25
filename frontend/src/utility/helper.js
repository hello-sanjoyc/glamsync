import { DateTime } from "luxon";

/**
 * Extracts the artist id from a JWT stored in localStorage as `authToken`.
 * Falls back to the provided default value when not available.
 */
export function getArtistId(defaultValue = 1) {
    try {
        if (typeof window === "undefined") return defaultValue;
        const token = localStorage.getItem("authToken");
        if (!token) return defaultValue;
        const base64Url = token.split(".")[1] || "";
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64 + "===".slice((base64.length + 3) % 4);
        const json = atob(padded);
        const payload = JSON.parse(json);
        return (
            payload?.artist_id || payload?.id || payload?.sub || defaultValue
        );
    } catch (err) {
        return defaultValue;
    }
}

export const now = () => DateTime.now(); // always fresh
export const zone = DateTime.local().zoneName;
export const locale = DateTime.local().locale;
/**
 * Converts an ISO datetime string to a specified format.
 *
 * @param {string} isoString - ISO datetime string (e.g., 2025-10-19T03:09:56.000Z)
 * @param {string} [format='dd-MMM-yyyy'] - Desired Luxon format string (e.g., 'yyyy-MM-dd HH:mm')
 * @param {boolean} [useUTC=true] - Whether to format using UTC or local time
 * @returns {string} Formatted date string
 */
export function formatIsoDate(
    isoString,
    format = "dd-MMM-yyyy",
    useUTC = true
) {
    if (!isoString) return "";

    try {
        const date = useUTC
            ? DateTime.fromISO(isoString, { zone: "utc" })
            : DateTime.fromISO(isoString);

        return date.toFormat(format);
    } catch (err) {
        console.error("Error formatting date:", err);
        return "";
    }
}

export function displayDateTime(date, format = "dd-LLL-yyyy") {
    let dt;

    if (date instanceof Date) {
        dt = DateTime.fromJSDate(date);
    } else if (typeof date === "string") {
        dt = DateTime.fromISO(date); // ISO strings
    } else if (typeof date === "number") {
        dt = DateTime.fromMillis(date); // timestamps
    } else if (date instanceof DateTime) {
        dt = date; // already Luxon
    } else {
        return null; // nonsense input
    }

    return dt.isValid ? dt.toFormat(format) : null;
}

export const convertToDate = (v) => {
    if (v instanceof DateTime) return v;
    if (v instanceof Date) return DateTime.fromJSDate(v);
    if (typeof v === "string") return DateTime.fromISO(v);
    if (typeof v === "number") return DateTime.fromMillis(v);
    throw new Error("Invalid date value");
};

export const formatDate = (dt) => convertToDate(dt).toFormat("yyyy-MM-dd");

export const startOfWeek = (v) =>
    convertToDate(v).setZone(zone).setLocale(locale).startOf("week");

export const startOfMonth = (v) =>
    convertToDate(v).setZone(zone).startOf("month");

export const endOfMonth = (v) => convertToDate(v).setZone(zone).endOf("month");

export const startOfQuarter = (v) =>
    convertToDate(v).setZone(zone).startOf("quarter");

export const endOfQuarter = (v) =>
    convertToDate(v).setZone(zone).endOf("quarter");

export const startOfYear = (v) =>
    convertToDate(v).setZone(zone).startOf("year");

export const endOfYear = (v) => convertToDate(v).setZone(zone).endOf("year");

export function formatMoney(amount, currency = "INR", locale = "en-IN") {
    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}

export function capitaliseFirstLetter(str) {
    if (str.length === 0) {
        return ""; // Handle empty string case
    }
    let lowerStr = String(str).toLowerCase();
    return String(lowerStr).charAt(0).toUpperCase() + String(lowerStr).slice(1);
}

export function capitalizeWords(str) {
    return str
        .toLowerCase()
        .split(" ")
        .filter(Boolean) // removes extra spaces
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

export function resolveStatusClass(value) {
    const st = (value || "").toString().toLowerCase();
    if (st === "pending") return "bg-amber-100 text-amber-700";
    if (st === "completed") return "bg-green-100 text-green-700";
    if (st === "cancelled") return "bg-red-100 text-red-700";
    if (st === "upcoming") return "bg-indigo-100 text-indigo-700";
    return "bg-lime-100 text-lime-700";
}
