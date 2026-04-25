import { Op, fn, col, literal } from "sequelize";
import { sequelize } from "../config/db.js";
import { cache } from "../config/redis.js";
import { logger } from "../config/logger.js";

import { Appointment } from "../models/Appointment.js";
import { Payment } from "../models/Payment.js";

import { parseLocalDate, toUTC, fromDB, nowInTZ } from "../utils/timezone.js";

const GROUP_FORMATS = {
    day: "%Y-%m-%d",
    week: "%x-W%v",
    month: "%Y-%m",
    quarter: "%Y-Q%q",
    year: "%Y",
};

const sanitizeGroupUnit = (value) =>
    Object.prototype.hasOwnProperty.call(GROUP_FORMATS, value)
        ? value
        : "month";

const numberify = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
};

// Build MySQL DATE_FORMAT bucket
const bucketExpression = (columnName, groupUnit) =>
    fn("DATE_FORMAT", col(columnName), GROUP_FORMATS[groupUnit]);

// Build WHERE clause using UTC conversion
const buildTZDateRange = (column, from, to, tz) => {
    if (!from && !to) return null;

    const range = {};

    if (from) {
        const localStart = parseLocalDate(from, tz).startOf("day");
        range[Op.gte] = toUTC(localStart);
    }
    if (to) {
        const localEnd = parseLocalDate(to, tz).endOf("day");
        range[Op.lte] = toUTC(localEnd);
    }

    return { [column]: range };
};

const statusList = ["pending", "scheduled", "completed", "cancelled"];
const paymentStatusList = ["unpaid", "partial", "paid"];
const paymentModeList = ["cash", "upi", "card", "bank", "other"];

const buildCacheKey = (artistId, type, params) =>
    [
        `artist:${artistId}`,
        "reports",
        type,
        ...Object.entries(params).map(([k, v]) => `${k}:${v ?? "any"}`),
    ].join(":");

/* ============================================================================
   APPOINTMENT REPORTS — TZ SAFE
============================================================================ */
export const getAppointmentReports = async (req, res) => {
    const artistId = req.user?.id;
    const tz = req.user.timezone;

    const {
        from,
        to,
        group = "month",
        status,
        payment_status,
    } = req.query || {};

    if (!artistId)
        return res.status(401).json({ error: "Authentication required" });

    const groupUnit = sanitizeGroupUnit(String(group).toLowerCase());

    const normalizedStatus =
        typeof status === "string" && statusList.includes(status.toLowerCase())
            ? status.toLowerCase()
            : null;

    const normalizedPaymentStatus =
        typeof payment_status === "string" &&
        paymentStatusList.includes(payment_status.toLowerCase())
            ? payment_status.toLowerCase()
            : null;

    const cacheKey = buildCacheKey(artistId, "appointments", {
        from,
        to,
        group: groupUnit,
        status: normalizedStatus,
        pay: normalizedPaymentStatus,
        tz,
    });

    const cached = await cache.get(cacheKey);
    if (cached) {
        logger.info(`Appointment report cache hit for artist ${artistId}`);
        return res.status(200).json(JSON.parse(cached));
    }

    const whereClause = { artist_id: artistId };

    // Status filters
    if (normalizedStatus) whereClause.status = normalizedStatus;
    if (normalizedPaymentStatus)
        whereClause.payment_status = normalizedPaymentStatus;

    // DATE FILTER — TIMEZONE SAFE
    const dateRange = buildTZDateRange("start_at", from, to, tz);
    if (dateRange) Object.assign(whereClause, dateRange);

    try {
        /* SUMMARY */
        const summary = await Appointment.findOne({
            attributes: [
                [fn("COUNT", col("id")), "total_appointments"],
                [fn("SUM", col("total")), "total_revenue"],
                [fn("SUM", col("tax_amt")), "total_tax"],
                [fn("SUM", col("travel_fee")), "total_travel"],
            ],
            where: whereClause,
            raw: true,
        });

        /* STATUS BREAKDOWN */
        const statusRows = await Appointment.findAll({
            attributes: ["status", [fn("COUNT", col("id")), "count"]],
            where: whereClause,
            group: ["status"],
            raw: true,
        });

        /* PAYMENT STATUS BREAKDOWN */
        const payRows = await Appointment.findAll({
            attributes: ["payment_status", [fn("COUNT", col("id")), "count"]],
            where: whereClause,
            group: ["payment_status"],
            raw: true,
        });

        /* TIMELINE */
        const bucketExpr = bucketExpression("start_at", groupUnit);

        const timeline = await Appointment.findAll({
            attributes: [
                [bucketExpr, "bucket"],
                [fn("COUNT", col("id")), "appointment_count"],
                [fn("SUM", col("total")), "total_amount"],
                [
                    fn(
                        "SUM",
                        literal(
                            "CASE WHEN status='completed' THEN 1 ELSE 0 END"
                        )
                    ),
                    "completed_count",
                ],
                [
                    fn(
                        "SUM",
                        literal(
                            "CASE WHEN payment_status='paid' THEN 1 ELSE 0 END"
                        )
                    ),
                    "paid_count",
                ],
            ],
            where: whereClause,
            group: [bucketExpr],
            order: [[bucketExpr, "ASC"]],
            raw: true,
        });

        /* TOTAL PAID VIA PAYMENTS TABLE */
        const apptIds = (
            await Appointment.findAll({
                attributes: ["id"],
                where: whereClause,
                raw: true,
            })
        ).map((r) => r.id);

        const totalPaid = apptIds.length
            ? Number(
                  (await Payment.sum("payment_amount", {
                      where: { appointment_id: { [Op.in]: apptIds } },
                  })) || 0
              )
            : 0;

        /* CITY BREAKDOWN */
        const topCities = await Appointment.findAll({
            attributes: ["city", [fn("COUNT", col("id")), "count"]],
            where: { ...whereClause, city: { [Op.ne]: null } },
            group: ["city"],
            order: [[fn("COUNT", col("id")), "DESC"]],
            limit: 5,
            raw: true,
        });

        /* FINAL CALCULATIONS */
        const totalAppointments = numberify(summary?.total_appointments);
        const totalRevenue = numberify(summary?.total_revenue);
        const totalTax = numberify(summary?.total_tax);
        const totalTravel = numberify(summary?.total_travel);

        const outstanding = Math.max(totalRevenue - totalPaid, 0);

        const avgValue =
            totalAppointments > 0 ? totalRevenue / totalAppointments : 0;

        /* RESULT */
        const result = {
            message: "Appointment report generated",
            filters: { from, to, group: groupUnit, status, payment_status },
            overview: {
                total_appointments: totalAppointments,
                total_revenue: Number(totalRevenue.toFixed(2)),
                total_tax: Number(totalTax.toFixed(2)),
                total_travel_fee: Number(totalTravel.toFixed(2)),
                total_paid: Number(totalPaid.toFixed(2)),
                total_outstanding: Number(outstanding.toFixed(2)),
                average_booking_value: Number(avgValue.toFixed(2)),
            },
            status_breakdown: statusList.reduce((acc, s) => {
                const row = statusRows.find((r) => r.status === s);
                acc[s] = numberify(row?.count);
                return acc;
            }, {}),
            payment_status_breakdown: paymentStatusList.reduce((acc, s) => {
                const row = payRows.find((r) => r.payment_status === s);
                acc[s] = numberify(row?.count);
                return acc;
            }, {}),
            timeline: timeline.map((r) => ({
                bucket: r.bucket,
                appointment_count: numberify(r.appointment_count),
                total_amount: Number(numberify(r.total_amount).toFixed(2)),
                completed_count: numberify(r.completed_count),
                paid_count: numberify(r.paid_count),
            })),
            top_cities: topCities.map((c) => ({
                city: c.city,
                count: numberify(c.count),
            })),
            timestamp: nowInTZ(tz).toISO(),
        };

        await cache.set(cacheKey, JSON.stringify(result), 300);

        return res.status(200).json(result);
    } catch (err) {
        logger.error("Appointment Report Error", err);
        return res.status(500).json({
            error: "Failed to generate appointment report",
            details: err.message,
        });
    }
};

/* ============================================================================
   PAYMENT REPORTS — TZ SAFE
============================================================================ */
export const getPaymentReports = async (req, res) => {
    const artistId = req.user?.id;
    const tz = req.user.timezone;

    const { from, to, group = "month", mode } = req.query || {};

    if (!artistId)
        return res.status(401).json({ error: "Authentication required" });

    const groupUnit = sanitizeGroupUnit(String(group).toLowerCase());
    const normalizedMode =
        typeof mode === "string" && paymentModeList.includes(mode.toLowerCase())
            ? mode.toLowerCase()
            : null;

    const cacheKey = buildCacheKey(artistId, "payments", {
        from,
        to,
        group: groupUnit,
        mode: normalizedMode,
        tz,
    });

    const cached = await cache.get(cacheKey);
    if (cached) {
        logger.info(`Payment report cache hit for artist ${artistId}`);
        return res.status(200).json(JSON.parse(cached));
    }

    const whereClause = { artist_id: artistId };
    if (normalizedMode) whereClause.payment_mode = normalizedMode;

    const dateRange = buildTZDateRange("payment_date", from, to, tz);
    if (dateRange) Object.assign(whereClause, dateRange);

    try {
        /* SUMMARY */
        const summary = await Payment.findOne({
            attributes: [
                [fn("COUNT", col("id")), "count"],
                [fn("SUM", col("payment_amount")), "total_received"],
            ],
            where: whereClause,
            raw: true,
        });

        /* BREAKDOWN BY MODE */
        const modeRows = await Payment.findAll({
            attributes: [
                "payment_mode",
                [fn("COUNT", col("id")), "count"],
                [fn("SUM", col("payment_amount")), "amount"],
            ],
            where: whereClause,
            group: ["payment_mode"],
            raw: true,
        });

        /* TIMELINE */
        const bucketExpr = bucketExpression("payment_date", groupUnit);

        const timeline = await Payment.findAll({
            attributes: [
                [bucketExpr, "bucket"],
                [fn("COUNT", col("id")), "count"],
                [fn("SUM", col("payment_amount")), "amount"],
            ],
            where: whereClause,
            group: [bucketExpr],
            order: [[bucketExpr, "ASC"]],
            raw: true,
        });

        /* RECENT PAYMENTS */
        const recent = await Payment.findAll({
            where: whereClause,
            order: [["payment_date", "DESC"]],
            limit: 10,
            raw: true,
        });

        const count = numberify(summary?.count);
        const totalReceived = numberify(summary?.total_received);

        const breakdown = paymentModeList.reduce((acc, m) => {
            const row = modeRows.find((r) => r.payment_mode === m);
            acc[m] = {
                count: numberify(row?.count),
                amount: Number(numberify(row?.amount).toFixed(2)),
            };
            return acc;
        }, {});

        const result = {
            message: "Payment report generated",
            filters: { from, to, group: groupUnit, mode: normalizedMode },
            overview: {
                count,
                total_received: Number(totalReceived.toFixed(2)),
                average_payment_value:
                    count > 0 ? Number((totalReceived / count).toFixed(2)) : 0,
            },
            mode_breakdown: breakdown,
            timeline: timeline.map((r) => ({
                bucket: r.bucket,
                count: numberify(r.count),
                total_received: Number(numberify(r.amount).toFixed(2)),
            })),
            recent_payments: recent.map((p) => ({
                ...p,
                payment_amount: Number(numberify(p.payment_amount).toFixed(2)),
                payment_date: fromDB(p.payment_date, tz).toISO(),
            })),
            timestamp: nowInTZ(tz).toISO(),
        };

        await cache.set(cacheKey, JSON.stringify(result), 300);

        return res.status(200).json(result);
    } catch (err) {
        logger.error("Payment Report Error", err);
        return res.status(500).json({
            error: "Failed to generate payment report",
            details: err.message,
        });
    }
};
