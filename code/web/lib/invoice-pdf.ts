import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Invoice, InvoiceItem } from "@/types/invoice";

interface Business {
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    country?: string | null;
}

interface Client {
    fullName?: string | null;
    email?: string | null;
    normalizedPhone?: string | null;
    addressLine1?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
}

// Brand colours
const PRIMARY: [number, number, number] = [188, 42, 112]; // rose/pink
const DARK: [number, number, number] = [40, 30, 35];
const MUTED: [number, number, number] = [130, 100, 115];
const RULE_CLR: [number, number, number] = [220, 195, 210];
const BG_PINK: [number, number, number] = [255, 240, 248]; // summary box fill
const GREEN: [number, number, number] = [22, 163, 74]; // advance paid
const WHITE: [number, number, number] = [255, 255, 255];

// jsPDF built-in fonts don't render ₹ — use "Rs." instead
function fmtAmt(minor: number, cur: string): string {
    const sym = cur === "INR" ? "Rs." : cur;
    const val = (minor / 100).toLocaleString("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    });
    return `${sym} ${val}`;
}

function fmtDate(d: string | null | undefined): string {
    if (!d) return "-";
    return new Date(d).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function hRule(
    doc: jsPDF,
    x1: number,
    y: number,
    x2: number,
    clr = RULE_CLR,
    w = 0.3,
) {
    doc.setDrawColor(...clr);
    doc.setLineWidth(w);
    doc.line(x1, y, x2, y);
}

interface PaymentPolicySettings {
    paymentTerms?: string | null;
    cancellationPolicy?: string | null;
    taxEnabled?: boolean;
    taxPercentage?: number;
}

const DEFAULT_PAYMENT_TERMS =
    "Advance payment confirms the appointment. The outstanding balance is payable upon " +
    "completion of service. Additional services will be charged separately. Eligible " +
    "refunds will be credited to the original payment method.";

const DEFAULT_CANCELLATION_POLICY =
    "24 hours or more: Free cancellation\n" +
    "12-24 hours: 25% cancellation charge\n" +
    "2-12 hours: 50% cancellation charge\n" +
    "Less than 2 hours / No-show: Prepayment forfeited\n" +
    "Service provider cancellation: Full refund\n\n" +
    "Cancellation charges are calculated on the booking value, capped at the amount paid. " +
    "Eligible refunds normally take 5-7 working days after initiation. Applicable statutory " +
    "rights remain unaffected.";

export function generateInvoicePdf(
    invoice: Invoice & { items: InvoiceItem[] },
    business?: Business | null,
    client?: Client | null,
    policySettings?: PaymentPolicySettings | null,
): void {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const cur = invoice.currency || "INR";
    const PW = doc.internal.pageSize.getWidth(); // 210
    const PH = doc.internal.pageSize.getHeight(); // 297
    const ML = 18;
    const MR = 18;
    const W = PW - ML - MR; // 174

    let y = 18;

    // ── 1. Header ──────────────────────────────────────────────────────────────
    // LEFT: italic bold business name in primary colour
    doc.setFont("helvetica", "bolditalic");
    doc.setFontSize(22);
    doc.setTextColor(...PRIMARY);
    doc.text(business?.name ?? "GlamSync", ML, y + 7);

    // sub-title beneath name
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text("Beauty & Wellness Management", ML, y + 13);

    // RIGHT: "INVOICE" large bold dark + invoice number smaller below
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(...DARK);
    doc.text("INVOICE", ML + W, y + 7, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(invoice.invoiceNumber, ML + W, y + 14, { align: "right" });

    y += 22;

    // coloured rule under header
    hRule(doc, ML, y, ML + W, PRIMARY, 0.5);
    y += 8;

    // ── 2. Bill From / Bill To ─────────────────────────────────────────────────
    const colW = W / 2 - 4;

    function partyBlock(
        x: number,
        label: string,
        name: string,
        lines: string[],
    ) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(...MUTED);
        doc.text(label, x, y);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(...DARK);
        doc.text(name, x, y + 6);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(...MUTED);
        let ly = y + 12;
        lines.forEach((l) => {
            const wrapped = doc.splitTextToSize(l, colW) as string[];
            wrapped.forEach((wl) => {
                doc.text(wl, x, ly);
                ly += 4.5;
            });
        });
    }

    const bizLines: string[] = [];
    const bizAddr = [business?.city, business?.state, business?.country]
        .filter(Boolean)
        .join(", ");
    if (bizAddr) bizLines.push(bizAddr);
    if (business?.email) bizLines.push(business.email);
    if (business?.phone) bizLines.push(business.phone);

    const clientLines: string[] = [];
    const apptDate = invoice.issuedAt
        ? `Appointment: ${fmtDate(invoice.issuedAt)}`
        : "";
    if (apptDate) clientLines.push(apptDate);
    if (client?.email) clientLines.push(client.email);
    if (client?.normalizedPhone) clientLines.push(client.normalizedPhone);
    const clientAddr = [client?.addressLine1, client?.city, client?.state]
        .filter(Boolean)
        .join(", ");
    if (clientAddr) clientLines.push(clientAddr);

    partyBlock(ML, "BILL FROM", business?.name ?? "—", bizLines);
    partyBlock(ML + W / 2 + 4, "BILL TO", client?.fullName ?? "—", clientLines);

    // advance y past the taller block (estimate ~6 + 6 + lines*4.5)
    const partyH =
        6 + 6 + Math.max(bizLines.length, clientLines.length) * 4.5 + 6;
    y += partyH;

    hRule(doc, ML, y, ML + W);
    y += 8;

    // ── 3. Items table (Description | Amount) ──────────────────────────────────
    autoTable(doc, {
        startY: y,
        margin: { left: ML, right: MR },
        head: [["Description", "Amount"]],
        body: [
            ...invoice.items.map((item) => [
                item.description,
                fmtAmt(item.totalMinor, cur),
            ]),
            ...(invoice.discountMinor > 0
                ? [["Discount", `- ${fmtAmt(invoice.discountMinor, cur)}`]]
                : []),
        ],
        styles: {
            fontSize: 9.5,
            textColor: DARK,
            cellPadding: { top: 4, bottom: 4, left: 0, right: 0 },
            lineColor: RULE_CLR,
            lineWidth: 0.2,
        },
        headStyles: {
            fillColor: WHITE,
            textColor: DARK,
            fontStyle: "bold",
            fontSize: 9.5,
            cellPadding: { top: 3, bottom: 4, left: 0, right: 0 },
            lineColor: RULE_CLR,
            lineWidth: { bottom: 0.4 },
        },
        columnStyles: {
            0: { cellWidth: "auto", halign: "left" },
            1: { cellWidth: 40, halign: "right" },
        },
        bodyStyles: { lineColor: RULE_CLR, lineWidth: { bottom: 0.2 } },
        alternateRowStyles: { fillColor: WHITE },
        tableLineColor: WHITE,
        tableLineWidth: 0,
        didParseCell: (data) => {
            // style the Discount row in muted colour
            if (
                data.row.index === invoice.items.length &&
                invoice.discountMinor > 0
            ) {
                data.cell.styles.textColor = MUTED;
            }
        },
    });

    y =
        (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
            .finalY + 6;

    // ── 4. Summary box (full width, pink bg) ───────────────────────────────────
    const boxPad = 5;
    const lineH = 7.5;

    const hasTax = invoice.taxMinor > 0;
    const hasAdvance = invoice.paidMinor > 0;
    const taxPct = policySettings?.taxPercentage ?? 0;

    // Count rows: subtotal + (tax?) + total + (advance?) + balance
    // hasAdvance adds: advance row (lineH+2) + divider gap (5) + balance row (lineH)
    // no advance: just balance row (lineH)
    const summaryRows = 2 + (hasTax ? 1 : 0); // subtotal + (tax) + total
    const advanceH = hasAdvance ? (lineH + 2 + 5 + lineH) : lineH; // advance+divider+balance OR just balance
    const boxH = boxPad * 2 + summaryRows * lineH + advanceH + boxPad;

    doc.setFillColor(...BG_PINK);
    doc.roundedRect(ML, y, W, boxH, 3, 3, "F");

    let by = y + boxPad + 5;

    // Subtotal row
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...DARK);
    doc.text("Subtotal", ML + boxPad, by);
    doc.setFont("helvetica", "normal");
    doc.text(fmtAmt(invoice.subtotalMinor - invoice.discountMinor, cur), ML + W - boxPad, by, { align: "right" });
    by += lineH;

    // Tax row (only if tax applied)
    if (hasTax) {
        const taxLabel = taxPct > 0 ? `Tax (${taxPct}%)` : "Tax";
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(...DARK);
        doc.text(taxLabel, ML + boxPad, by);
        doc.text(fmtAmt(invoice.taxMinor, cur), ML + W - boxPad, by, { align: "right" });
        by += lineH;
    }

    // Total amount
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...DARK);
    doc.text("Total amount", ML + boxPad, by);
    doc.text(fmtAmt(invoice.totalMinor, cur), ML + W - boxPad, by, { align: "right" });
    by += lineH;

    if (hasAdvance) {
        // Advance paid row in green
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(...DARK);
        doc.text("Advance paid", ML + boxPad, by);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...GREEN);
        doc.text(fmtAmt(invoice.paidMinor, cur), ML + W - boxPad, by, { align: "right" });
        by += lineH + 2;

        // thin divider before balance due
        hRule(doc, ML + boxPad, by, ML + W - boxPad, RULE_CLR, 0.3);
        by += 5;
    }

    // Balance due — bold primary
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...PRIMARY);
    doc.text("Balance due", ML + boxPad, by);
    doc.text(fmtAmt(invoice.balanceMinor, cur), ML + W - boxPad, by, { align: "right" });

    y += boxH + 20;

    // ── 5. Payment Terms ───────────────────────────────────────────────────────
    const terms = policySettings?.paymentTerms || DEFAULT_PAYMENT_TERMS;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...PRIMARY);
    doc.text("Payment Terms & Conditions", ML, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    const termLines = doc.splitTextToSize(terms, W) as string[];
    termLines.forEach((l) => {
        doc.text(l, ML, y);
        y += 4.5;
    });

    y += 6;
    hRule(doc, ML, y, ML + W);
    y += 8;

    // ── 6. Cancellation & Refund Policy ───────────────────────────────────────
    const cancellationText = policySettings?.cancellationPolicy || DEFAULT_CANCELLATION_POLICY;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...PRIMARY);
    doc.text("Cancellation & Refund Policy", ML, y);
    y += 6;

    // Render as plain wrapped text (user may format freely)
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    const cancelLines = doc.splitTextToSize(cancellationText, W) as string[];
    cancelLines.forEach((l) => {
        doc.text(l, ML, y);
        y += 4.5;
    });

    y += 6;
    hRule(doc, ML, y, ML + W);
    y += 8;

    // ── 7. Footer ──────────────────────────────────────────────────────────────
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...PRIMARY);
    doc.text("Thank you for choosing us!", PW / 2, y, { align: "center" });
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text("Powered by GlamSync · https://glamsync.app", PW / 2, y, {
        align: "center",
    });
    y += 4.5;
    doc.text("This is a computer-generated invoice.", PW / 2, y, {
        align: "center",
    });

    // ── Open as named blob URL (avoids CSP frame-src block) ───────────────────
    const blob = doc.output("blob");
    const blobUrl = URL.createObjectURL(
        new File([blob], `${invoice.invoiceNumber}.pdf`, {
            type: "application/pdf",
        }),
    );
    window.open(blobUrl, "_blank");
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}
