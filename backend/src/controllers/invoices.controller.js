import ejs from "ejs";
import path from "path";
import puppeteer from "puppeteer";
import { fileURLToPath } from "url";
import { sequelize } from "../config/db.js";
import { Op } from "sequelize";
import { logger } from "../config/logger.js";
import {
    sendInvoiceEmail,
    sendReceiptEmail,
} from "../services/emailService.js";

import { Appointment } from "../models/Appointment.js";
import { AppointmentService } from "../models/AppointmentService.js";
import { AppointmentAddon } from "../models/AppointmentAddon.js";
import { Invoice } from "../models/Invoice.js";
import { Artist } from "../models/Artist.js";
import { Payment } from "../models/Payment.js";
import { Client } from "../models/Client.js";

import {
    capitalizeWords,
    generateInvoiceNumber,
    generateReceiptNumber,
    formatMoney,
    numberToCurrencyWords,
    getImageUrl,
} from "../utils/helper.js";

import {
    parseLocalDate,
    toUTC,
    localTime,
    localToUTC,
    fromDB,
    nowInTZ,
} from "../utils/timezone.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* -------------------------------------------------------------
   1. CREATE INVOICE (TIMEZONE SAFE)
------------------------------------------------------------- */
export const createInvoice = async (req, res) => {
    const artistId = req.user?.id;
    const artistTZ = req.user?.timezone;

    const {
        appointment_id,
        client,
        artist,
        items = [],
        discount = 0,
        totals = {},
        notes = null,
    } = req.body;

    try {
        if (!artistId || !appointment_id) {
            return res.status(400).json({
                error: "artist authentication and appointment_id are required",
            });
        }

        const t = await sequelize.transaction();
        try {
            const appointment = await Appointment.findOne({
                where: { id: appointment_id, artist_id: artistId },
                transaction: t,
            });

            if (!appointment) {
                await t.rollback();
                return res
                    .status(404)
                    .json({ message: "Appointment not found" });
            }

            // original amounts
            const originalAmt = Number(totals?.amount ?? 0);
            const discountValue = Number(discount ?? 0);
            const taxableAmt = Number(Math.max(originalAmt - discountValue, 0));
            const taxRate = Number(req.user?.tax_percent ?? 0);
            const taxAmt = Number(((taxableAmt * taxRate) / 100).toFixed(2));
            const totalAmt = Number((taxableAmt + taxAmt).toFixed(2));

            // Today + Due date in artist TZ → then to UTC
            const today = nowInTZ(artistTZ);
            const due = today.plus({ days: 7 });

            const inv_number = await generateInvoiceNumber(artistId, t);

            const invoice = await Invoice.create(
                {
                    artist_id: artistId,
                    appointment_id,
                    number: inv_number,
                    original_amt: originalAmt,
                    discount_type: "flat",
                    discount_value: discountValue,
                    taxable_amt: taxableAmt,
                    tax_rate: taxRate,
                    tax_amt: taxAmt,
                    total_amt: totalAmt,

                    issued_at: toUTC(today),
                    due_at: toUTC(due),

                    status: "draft",
                    pdf_url: null,
                    invoice_data: JSON.stringify({
                        client,
                        artist,
                        items,
                        discount,
                        totals,
                        notes,
                    }),

                    is_sent: 0,
                    created_at: toUTC(today),
                    updated_at: toUTC(today),
                },
                { transaction: t }
            );

            // update appointment
            await Appointment.update(
                {
                    original_amt: originalAmt,
                    discount_type: "flat",
                    discount_value: discountValue,
                    taxable_amt: taxableAmt,
                    tax_percent: taxRate,
                    tax_amt: taxAmt,
                    total: totalAmt,
                    has_invoice: 1,
                },
                { where: { id: appointment_id }, transaction: t }
            );

            await t.commit();

            return res.status(201).json({
                message: "Invoice created successfully",
                data: invoice,
                timestamp: nowInTZ(artistTZ).toISO(),
            });
        } catch (err) {
            await t.rollback();
            logger.error("Error creating invoice", err);
            return res.status(500).json({
                error: "Failed to create invoice",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in createInvoice", err);
        return res
            .status(500)
            .json({ error: "Something went wrong", details: err.message });
    }
};

/* -------------------------------------------------------------
   2. GET INVOICE (TIMEZONE SAFE)
------------------------------------------------------------- */
export const getInvoice = async (req, res) => {
    const artistId = req.user?.id;
    const artistTZ = req.user?.timezone;
    const { appointmentId } = req.params;

    try {
        const appointment = await Appointment.findOne({
            where: { id: appointmentId, artist_id: artistId },
            include: [
                { model: AppointmentService, as: "services" },
                { model: AppointmentAddon, as: "addons" },
                {
                    model: Client,
                    as: "client",
                    attributes: [
                        "id",
                        "name",
                        "email",
                        "phone",
                        "gender",
                        "dob",
                        "profile",
                        "city",
                    ],
                },
            ],
        });

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found",
                timestamp: nowInTZ(artistTZ).toISO(),
            });
        }

        return res.status(200).json({
            message: "Invoice data generated",
            data: {
                appointment,
                client: appointment.client,
                services: appointment.services,
                addons: appointment.addons,
            },
            timestamp: nowInTZ(artistTZ).toISO(),
        });
    } catch (err) {
        logger.error("Error generating invoice data", err);
        return res
            .status(500)
            .json({ error: "Failed to load invoice", details: err.message });
    }
};

/* -------------------------------------------------------------
   3. GET PAYMENTS BY INVOICE
------------------------------------------------------------- */
export const getPaymentsByInvoice = async (req, res) => {
    const artistId = req.user?.id;
    const { invoiceId } = req.params;
    const artistTZ = req.user?.timezone;

    try {
        const invoice = await Invoice.findOne({
            where: { id: invoiceId, artist_id: artistId },
        });

        if (!invoice) {
            return res.status(404).json({ message: "Invoice not found" });
        }

        const payments = await Payment.findAll({
            where: { invoice_id: invoiceId },
            order: [["payment_date", "DESC"]],
        });

        const total_received = Number(
            (await Payment.sum("payment_amount", {
                where: { invoice_id: invoiceId },
            })) || 0
        );
        const total_payable = Number(invoice.total_amt || 0);

        return res.status(200).json({
            message: "Payments fetched",
            data: {
                invoice,
                payments,
                total_received,
                pending: Math.max(total_payable - total_received, 0),
            },
            timestamp: nowInTZ(artistTZ).toISO(),
        });
    } catch (err) {
        logger.error("Error fetching payments", err);
        return res
            .status(500)
            .json({ error: "Failed to fetch payments", details: err.message });
    }
};

/* -------------------------------------------------------------
   4. ADD PAYMENT (TIMEZONE SAFE)
------------------------------------------------------------- */
export const addInvoicePayment = async (req, res) => {
    const artistId = req.user?.id;
    const artistTZ = req.user?.timezone;

    const {
        appointment_id,
        bank_name,
        payment_ref_date,
        payment_ref_no,
        invoice_id,
        payment_amount,
        payment_date,
        payment_mode,
    } = req.body;

    try {
        if (!payment_date) {
            return res.status(400).json({ error: "payment_date is required" });
        }

        const time = localTime(artistTZ);
        const payment_date_str = `${payment_date}T${time}`;
        const paidAtUTC = localToUTC(payment_date_str, artistTZ);

        const payment_ref_date_str = `${payment_ref_date}T${time}`;
        const paidRefAtUTC = localToUTC(payment_ref_date_str, artistTZ);

        console.log("paidAtUTC....", paidAtUTC, paidRefAtUTC);

        const t = await sequelize.transaction();
        try {
            const invoice = await Invoice.findOne({
                where: { id: invoice_id, artist_id: artistId },
                transaction: t,
            });

            if (!invoice) {
                await t.rollback();
                return res.status(404).json({ message: "Invoice not found" });
            }

            const receipt_no = await generateReceiptNumber(artistId, t);

            const payment = await Payment.create(
                {
                    artist_id: artistId,
                    appointment_id: appointment_id || invoice.appointment_id,
                    invoice_id,
                    receipt_no,
                    payment_mode,
                    payment_amount,
                    payment_date: paidAtUTC,

                    payment_ref_no: payment_ref_no || null,
                    payment_ref_date: paidRefAtUTC,
                    bank_name: bank_name || null,

                    created_at: toUTC(nowInTZ(artistTZ)),
                },
                { transaction: t }
            );

            await t.commit();

            return res.status(201).json({
                message: "Payment added",
                data: payment,
                timestamp: nowInTZ(artistTZ).toISO(),
            });
        } catch (err) {
            await t.rollback();
            logger.error("Error adding payment", err);
            return res
                .status(500)
                .json({ error: "Failed", details: err.message });
        }
    } catch (err) {
        logger.error("Unhandled error addPayment", err);
        return res
            .status(500)
            .json({ error: "Something went wrong", details: err.message });
    }
};

/* -------------------------------------------------------------
   5. DOWNLOAD INVOICE PDF (TIMEZONE SAFE)
------------------------------------------------------------- */
export const downloadInvoice = async (req, res) => {
    const artistId = req.user?.id;
    const artistUser = req.user;
    const { invoiceNumber } = req.params;

    const tz = artistUser.timezone;

    try {
        const invoice = await Invoice.findOne({
            where: { number: invoiceNumber, artist_id: artistId },
        });

        if (!invoice)
            return res.status(404).json({ message: "Invoice not found" });

        const appointment = await Appointment.findOne({
            where: { id: invoice.appointment_id },
            include: [
                { model: Client, as: "client" },
                { model: AppointmentService, as: "services" },
                { model: AppointmentAddon, as: "addons" },
            ],
        });

        // Convert dates
        const issued = fromDB(invoice.issued_at, tz).toFormat("dd MMM yyyy");
        const due = fromDB(invoice.due_at, tz).toFormat("dd MMM yyyy");
        const apptTime = fromDB(appointment.start_at, tz).toFormat(
            "dd MMM yyyy, hh:mm a"
        );

        const invData = invoice.invoice_data
            ? JSON.parse(invoice.invoice_data)
            : {};
        const items = (invData.items || []).map((it) => ({
            name: it.name,
            qty: it.qty,
            rate: formatMoney(it.rate),
            total: formatMoney(it.rate * it.qty),
        }));

        const data = {
            invNumber: invoiceNumber,
            invoiceDate: issued,
            dueDate: due,
            appointmentDateTime: apptTime,
            billedTo: appointment.client,
            billedFrom: artistUser,
            artistLogo: artistUser.logo_url
                ? getImageUrl(artistUser.logo_url)
                : null,
            items,
            subtotal: formatMoney(invoice.original_amt),
            discount: formatMoney(invoice.discount_value),
            taxRate: invoice.tax_rate,
            taxAmount: formatMoney(invoice.tax_amt),
            totalAmount: formatMoney(invoice.total_amt),
        };

        const template = path.join(__dirname, "../views/invoices/invoice.ejs");
        const html = await ejs.renderFile(
            template,
            { invoice: data },
            { async: true }
        );

        const browser = await puppeteer.launch({
            executablePath: "/usr/bin/chromium-browser",
            headless: "new",
            args: [
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--disable-dev-shm-usage",
                "--disable-gpu",
            ],
        });
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: "networkidle0" });
        const pdf = await page.pdf({ format: "A4", printBackground: true });
        await browser.close();

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename=invoice-${invoiceNumber}.pdf`
        );
        return res.status(200).send(pdf);
    } catch (err) {
        logger.error("Invoice PDF error", err);
        return res
            .status(500)
            .json({ error: "Failed to generate invoice PDF" });
    }
};

/* -------------------------------------------------------------
   6. SHARE INVOICE (TIMEZONE SAFE)
------------------------------------------------------------- */
export const shareInvoice = async (req, res) => {
    const artistId = req.user?.id;
    const artistUser = req.user;
    const tz = artistUser.timezone;
    const { invoiceNumber } = req.params;

    try {
        const invoice = await Invoice.findOne({
            where: { number: invoiceNumber, artist_id: artistId },
        });

        if (!invoice) return res.status(404).json({ message: "Not found" });

        const appointment = await Appointment.findOne({
            where: { id: invoice.appointment_id },
            include: [{ model: Client, as: "client" }],
        });

        const client = appointment.client;
        const clientEmail = client.email;

        const issued = fromDB(invoice.issued_at, tz).toFormat("dd MMM yyyy");
        const due = fromDB(invoice.due_at, tz).toFormat("dd MMM yyyy");

        const invData = JSON.parse(invoice.invoice_data || "{}");

        const template = path.join(__dirname, "../views/invoices/invoice.ejs");
        const html = await ejs.renderFile(
            template,
            {
                invoice: {
                    invNumber: invoiceNumber,
                    invoiceDate: issued,
                    dueDate: due,
                    billedFrom: artistUser,
                    billedTo: client,
                    items: invData.items || [],
                    subtotal: formatMoney(invoice.original_amt),
                    discount: formatMoney(invoice.discount_value),
                    taxRate: invoice.tax_rate,
                    taxAmount: formatMoney(invoice.tax_amt),
                    totalAmount: formatMoney(invoice.total_amt),
                    currency: "INR",
                },
            },
            { async: true }
        );

        const browser = await puppeteer.launch({
            //executablePath: "/usr/bin/chromium-browser",
            headless: "new",
            args: [
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--disable-dev-shm-usage",
                "--disable-gpu",
            ],
        });
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: "networkidle0" });
        const pdf = await page.pdf({ format: "A4", printBackground: true });
        await browser.close();

        await sendInvoiceEmail({
            client,
            artist: artistUser,
            invoiceNumber,
            pdfBuffer: pdf,
        });

        return res.json({
            message: "Invoice shared",
            timestamp: nowInTZ(tz).toISO(),
        });
    } catch (err) {
        logger.error("Share invoice error", err);
        return res.status(500).json({ error: "Failed to share invoice" });
    }
};

/* -------------------------------------------------------------
   7. DOWNLOAD RECEIPT PDF (TIMEZONE SAFE)
------------------------------------------------------------- */
export const downloadReceipt = async (req, res) => {
    const artistId = req.user?.id;
    const artistUser = req.user;
    const tz = artistUser.timezone;
    const { mrNumber } = req.params;

    try {
        const payment = await Payment.findOne({
            where: { artist_id: artistId, receipt_no: mrNumber },
        });

        if (!payment)
            return res.status(404).json({ message: "Payment not found" });

        const appointment = await Appointment.findOne({
            where: { id: payment.appointment_id },
            include: [{ model: Client, as: "client" }],
        });

        const client = appointment.client;
        const paymentDate = fromDB(payment.payment_date, tz).toFormat(
            "dd MMM yyyy"
        );

        const template = path.join(__dirname, "../views/receipts/receipt.ejs");
        const html = await ejs.renderFile(
            template,
            {
                receipt: {
                    billedFrom: artistUser,
                    billedTo: client,
                    payments: [
                        {
                            receiptNo: mrNumber,
                            paymentAmount: formatMoney(payment.payment_amount),
                            paymentAmountWords: numberToCurrencyWords(
                                payment.payment_amount
                            ),
                            paymentDate,
                            paymentMode: payment.payment_mode.toUpperCase(),
                        },
                    ],
                },
            },
            { async: true }
        );

        const browser = await puppeteer.launch({
            executablePath: "/usr/bin/chromium-browser",
            headless: "new",
            args: [
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--disable-dev-shm-usage",
                "--disable-gpu",
            ],
        });
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: "networkidle0" });
        const pdf = await page.pdf({
            format: "A5",
            landscape: true,
            printBackground: true,
        });
        await browser.close();

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename=MR-${mrNumber}.pdf`
        );
        return res.status(200).send(pdf);
    } catch (err) {
        logger.error("Receipt PDF error", err);
        return res.status(500).json({ error: "Failed to generate receipt" });
    }
};

/* -------------------------------------------------------------
   8. SHARE RECEIPT (TIMEZONE SAFE)
------------------------------------------------------------- */
export const shareReceipt = async (req, res) => {
    const artistId = req.user?.id;
    const artistUser = req.user;
    const tz = artistUser.timezone;
    const { mrNumber } = req.params;

    try {
        const payment = await Payment.findOne({
            where: { artist_id: artistId, receipt_no: mrNumber },
        });

        if (!payment)
            return res.status(404).json({ message: "Payment not found" });

        const appointment = await Appointment.findOne({
            where: { id: payment.appointment_id },
            include: [{ model: Client, as: "client" }],
        });

        const client = appointment.client;
        const paymentDate = fromDB(payment.payment_date, tz).toFormat(
            "dd MMM yyyy"
        );

        const template = path.join(__dirname, "../views/receipts/receipt.ejs");
        const html = await ejs.renderFile(
            template,
            {
                receipt: {
                    billedFrom: artistUser,
                    billedTo: client,
                    payments: [
                        {
                            receiptNo: mrNumber,
                            paymentAmount: formatMoney(payment.payment_amount),
                            paymentDate,
                            paymentMode: payment.payment_mode.toUpperCase(),
                        },
                    ],
                },
            },
            { async: true }
        );

        const browser = await puppeteer.launch({
            executablePath: "/usr/bin/chromium-browser",
            headless: "new",
            args: [
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--disable-dev-shm-usage",
                "--disable-gpu",
            ],
        });
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: "networkidle0" });
        const pdf = await page.pdf({
            format: "A5",
            landscape: true,
            printBackground: true,
        });
        await browser.close();

        await sendReceiptEmail({
            client,
            artist: artistUser,
            receiptNumber: mrNumber,
            pdfBuffer: pdf,
        });

        return res.json({
            message: "Money receipt shared",
            timestamp: nowInTZ(tz).toISO(),
        });
    } catch (err) {
        logger.error("Share receipt error", err);
        return res.status(500).json({ error: "Failed to share receipt" });
    }
};
