// controllers/payment.controller.js  — FINAL TIMEZONE-SAFE VERSION

import { sequelize } from "../config/db.js";
import { Op } from "sequelize";
import { redis, deleteKeysByPattern } from "../config/redis.js";
import { logger } from "../config/logger.js";

import { Appointment } from "../models/Appointment.js";
import { Payment } from "../models/Payment.js";
import { Invoice } from "../models/Invoice.js";

import {
    parseLocalDate,
    toUTC,
    fromDB,
    nowInTZ,
    localToUTC,
} from "../utils/timezone.js";

import { generateReceiptNumber, capitalizeWords } from "../utils/helper.js";

/* ============================================================================
   PAYMENT MODES MAP
============================================================================ */
const modeMap = {
    CASH: "cash",
    UPI: "upi",
    CARD: "card",
    NETBANKING: "bank",
    CHEQUE: "bank",
    BANK: "bank",
    OTHER: "other",
};

/* ============================================================================
   1. GET PAYMENTS (ARTIST WIDE) — TIMEZONE SAFE FILTERING
============================================================================ */
export const getPaymentsByArtist = async (req, res) => {
    const { artistId } = req.params;
    const { from, to, method } = req.query;
    const tz = req.user.timezone;

    try {
        const where = { artist_id: artistId };

        // payment mode filter
        if (method) {
            const m = modeMap[String(method).trim().toUpperCase()] || null;
            if (m) where.payment_mode = m;
        }

        // DATE RANGE FILTER (LOCAL → UTC)
        if (from && to) {
            const start = parseLocalDate(from, tz).startOf("day");
            const end = parseLocalDate(to, tz).endOf("day");

            where.payment_date = {
                [Op.between]: [toUTC(start), toUTC(end)],
            };
        }

        const payments = await Payment.findAll({
            where,
            order: [["payment_date", "DESC"]],
        });

        return res.status(200).json({
            message: "Payments fetched successfully",
            count: payments.length,
            data: payments,
            timestamp: nowInTZ(tz).toISO(),
        });
    } catch (err) {
        logger.error("Error fetching payments", err);
        return res.status(500).json({
            error: "Failed to fetch payments",
            details: err.message,
        });
    }
};

/* ============================================================================
   2. GET SINGLE PAYMENT
============================================================================ */
export const getPaymentById = async (req, res) => {
    const { artistId, paymentId } = req.params;
    const tz = req.user.timezone;

    try {
        const payment = await Payment.findOne({
            where: { id: paymentId, artist_id: artistId },
        });

        if (!payment) {
            return res.status(404).json({
                message: "Payment not found",
                timestamp: nowInTZ(tz).toISO(),
            });
        }

        return res.status(200).json({
            message: "Payment fetched successfully",
            data: payment,
            timestamp: nowInTZ(tz).toISO(),
        });
    } catch (err) {
        logger.error("Error fetching payment by ID", err);
        return res
            .status(500)
            .json({ error: "Failed to fetch payment", details: err.message });
    }
};

/* ============================================================================
   3. CREATE PAYMENT (CORRECT, TIMEZONE-SAFE, UPDATES INVOICE + APPOINTMENT)
============================================================================ */
export const createPayment = async (req, res) => {
    const { artistId, appointmentId } = req.params;
    const {
        invoice_id,
        method,
        amount,
        reference,
        notes,
        payment_date,
        bank_name,
        payment_ref_date,
    } = req.body;

    const tz = req.user.timezone;

    if (!payment_date) {
        return res.status(400).json({ error: "Payment date is required" });
    }

    const paymentMode = modeMap[String(method).trim().toUpperCase()] || "other";

    /* const payDateLocal = parseLocalDate(payment_date, tz);
    const payDateUTC = toUTC(payDateLocal); */
    const localTime = localTime(tz);
    const payment_date_str = `${payment_date}T${localTime}`;
    const payDateUTC = localToUTC(payment_date_str, tz);

    const refDateUTC = payment_ref_date
        ? localToUTC(payment_ref_date, tz) //toUTC(parseLocalDate(payment_ref_date, tz))
        : null;

    const t = await sequelize.transaction();

    try {
        const appointment = await Appointment.findOne({
            where: { id: appointmentId, artist_id: artistId },
            transaction: t,
        });

        if (!appointment) {
            await t.rollback();
            return res.status(404).json({ message: "Appointment not found" });
        }

        // Optional invoice
        const invoice = invoice_id
            ? await Invoice.findOne({
                  where: { id: invoice_id, artist_id: artistId },
                  transaction: t,
              })
            : null;

        // Generate MR number
        const receipt_no = await generateReceiptNumber(artistId, t);

        const payment = await Payment.create(
            {
                artist_id: artistId,
                appointment_id: appointmentId,
                invoice_id: invoice_id || null,
                receipt_no,
                payment_mode: paymentMode,
                payment_amount: Number(amount),
                payment_date: payDateUTC,
                payment_ref_no: reference || null,
                payment_ref_date: refDateUTC,
                bank_name: bank_name || null,
                notes: notes || null,
                created_at: toUTC(nowInTZ(tz)),
            },
            { transaction: t }
        );

        // UPDATE INVOICE TOTAL RECEIVED
        if (invoice) {
            const total_received = Number(
                (await Payment.sum("payment_amount", {
                    where: { invoice_id },
                    transaction: t,
                })) || 0
            );

            const total_payable = Number(invoice.total_amt || 0);
            const pending = Math.max(total_payable - total_received, 0);

            if (pending <= 0) {
                await invoice.update(
                    { status: "paid", updated_at: toUTC(nowInTZ(tz)) },
                    { transaction: t }
                );
            } else {
                await invoice.update(
                    { status: "partial", updated_at: toUTC(nowInTZ(tz)) },
                    { transaction: t }
                );
            }

            // UPDATE appointment payment_status
            await appointment.update(
                {
                    payment_status: pending <= 0 ? "paid" : "partial",
                },
                { transaction: t }
            );
        }

        await t.commit();

        // Clear caches
        await Promise.all([
            redis.del(`artist:${artistId}:appointment:${appointmentId}`),
            invoice_id
                ? redis.del(`artist:${artistId}:invoice:${invoice_id}`)
                : null,
            deleteKeysByPattern(`artist:${artistId}:appointments:status:*`),
            appointment?.client_id
                ? deleteKeysByPattern(
                      `artist:${artistId}:client:${appointment.client_id}:appointments:*`
                  )
                : null,
        ]);

        return res.status(201).json({
            message: "Payment recorded successfully",
            data: payment,
            timestamp: nowInTZ(tz).toISO(),
        });
    } catch (err) {
        await t.rollback();
        logger.error("Error creating payment", err);
        return res
            .status(500)
            .json({ error: "Failed to record payment", details: err.message });
    }
};

/* ============================================================================
   4. DELETE PAYMENT (VOID PAYMENT) ✔ Updates invoice + appointment
============================================================================ */
export const deletePayment = async (req, res) => {
    const { artistId, paymentId } = req.params;
    const tz = req.user.timezone;

    const t = await sequelize.transaction();

    try {
        const payment = await Payment.findOne({
            where: { id: paymentId, artist_id: artistId },
            transaction: t,
        });

        if (!payment) {
            await t.rollback();
            return res.status(404).json({ message: "Payment not found" });
        }

        const invoiceId = payment.invoice_id;
        const appointmentId = payment.appointment_id;

        await Payment.destroy({
            where: { id: paymentId, artist_id: artistId },
            transaction: t,
        });

        // Recalculate invoice + appointment status
        if (invoiceId) {
            const invoice = await Invoice.findOne({
                where: { id: invoiceId, artist_id: artistId },
                transaction: t,
            });

            const total_received = Number(
                (await Payment.sum("payment_amount", {
                    where: { invoice_id: invoiceId },
                    transaction: t,
                })) || 0
            );

            const total_payable = Number(invoice.total_amt || 0);
            const pending = Math.max(total_payable - total_received, 0);

            // Update invoice status
            await invoice.update(
                {
                    status:
                        pending <= 0
                            ? "paid"
                            : pending > 0 && total_received > 0
                            ? "partial"
                            : "unpaid",
                },
                { transaction: t }
            );

            // Update appointment status
            await Appointment.update(
                {
                    payment_status:
                        pending <= 0
                            ? "paid"
                            : total_received > 0
                            ? "partial"
                            : "unpaid",
                },
                {
                    where: { id: appointmentId },
                    transaction: t,
                }
            );
        }

        await t.commit();

        // Clean caches
        if (invoiceId)
            await redis.del(`artist:${artistId}:invoice:${invoiceId}`);
        if (appointmentId)
            await redis.del(`artist:${artistId}:appointment:${appointmentId}`);

        return res.status(200).json({
            message: "Payment deleted successfully",
            deleted_payment_id: paymentId,
            timestamp: nowInTZ(tz).toISO(),
        });
    } catch (err) {
        await t.rollback();
        logger.error("Error deleting payment", err);
        return res
            .status(500)
            .json({ error: "Failed to delete payment", details: err.message });
    }
};
