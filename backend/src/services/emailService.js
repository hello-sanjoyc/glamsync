import path from "path";
import ejs from "ejs";
import { fileURLToPath } from "url";
import { env } from "../config/env.js";
import { enqueueEmail } from "../config/producer.js";
import { serializeAttachments } from "../utils/emailJob.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEMPLATE_PATHS = {
    welcome: path.join(__dirname, "../views/emails/welcome.ejs"),
    renewal: path.join(__dirname, "../views/emails/renewal.ejs"),
    upgrade: path.join(__dirname, "../views/emails/upgrade.ejs"),
    planExpired: path.join(__dirname, "../views/emails/planExpired.ejs"),
    invoice: path.join(__dirname, "../views/emails/invoice.ejs"),
    receipt: path.join(__dirname, "../views/emails/receipt.ejs"),
};

async function renderEmailTemplate(template, data) {
    const templatePath = TEMPLATE_PATHS[template];
    if (!templatePath) {
        throw new Error(`Email template ${template} not found`);
    }
    return ejs.renderFile(templatePath, data);
}

async function queueEmail(job) {
    const attachments = serializeAttachments(job.attachments);

    return enqueueEmail({
        ...job,
        attachments,
    });
}

export async function sendWelcomeEmail({ artist, plan }) {
    if (!artist?.email) throw new Error("Artist email missing for welcome");

    const html = await renderEmailTemplate("welcome", {
        artist,
        plan,
        appName: env.APP_NAME,
        appUrl: env.APP_URL,
    });

    return queueEmail({
        to: artist.email,
        subject: `Welcome to ${env.APP_NAME}!`,
        html,
    });
}

export async function sendRenewalEmail({
    artist,
    plan,
    introText,
    startStr,
    endStr,
    subject,
}) {
    if (!artist?.email) throw new Error("Artist email missing for renewal");

    const html = await renderEmailTemplate("renewal", {
        artist,
        plan,
        appName: env.APP_NAME,
        appUrl: env.APP_URL,
        introText,
        startStr,
        endStr,
    });

    return queueEmail({
        to: artist.email,
        subject: subject || "Your plan has been renewed",
        html,
    });
}

export async function sendPlanExpiredEmail({
    artist,
    planName,
    cycleEndStr,
    renewalToken = "",
}) {
    if (!artist?.email) throw new Error("Artist email missing for expiry");

    const html = await renderEmailTemplate("planExpired", {
        artistName: artist.name || "there",
        planName,
        cycleEndStr,
        appName: env.APP_NAME,
        appUrl: env.APP_URL,
        renewalToken,
    });

    return queueEmail({
        to: artist.email,
        subject: `Your ${planName} Subscription Has Expired`,
        html,
    });
}

export async function sendUpgradeEmail({
    artist,
    plan,
    introText,
    startStr,
    endStr,
    subject,
}) {
    if (!artist?.email) throw new Error("Artist email missing for renewal");

    const html = await renderEmailTemplate("upgrade", {
        artist,
        plan,
        appName: env.APP_NAME,
        appUrl: env.APP_URL,
        introText,
        startStr,
        endStr,
    });

    return queueEmail({
        to: artist.email,
        subject: subject || "Your plan has been upgraded",
        html,
    });
}

export async function sendInvoiceEmail({
    client,
    artist,
    invoiceNumber,
    pdfBuffer,
}) {
    if (!client?.email) throw new Error("Client email missing for invoice");
    if (!invoiceNumber) throw new Error("Invoice number required");

    const html = await renderEmailTemplate("invoice", {
        client,
        artist,
        invoiceNumber,
    });

    return queueEmail({
        to: client.email,
        subject: `Invoice #${invoiceNumber} from ${
            artist?.brand_name || artist?.name || env.APP_NAME
        }`,
        html,
        attachments: [
            {
                filename: `invoice-${invoiceNumber}.pdf`,
                content: pdfBuffer,
                contentType: "application/pdf",
            },
        ],
    });
}

export async function sendReceiptEmail({
    client,
    artist,
    receiptNumber,
    pdfBuffer,
}) {
    if (!client?.email) throw new Error("Client email missing for receipt");
    if (!receiptNumber) throw new Error("Receipt number required");

    const html = await renderEmailTemplate("receipt", {
        client,
        artist,
        receiptNumber,
    });

    return queueEmail({
        to: client.email,
        subject: `Money Receipt #${receiptNumber} from ${
            artist?.brand_name || artist?.name || env.APP_NAME
        }`,
        html,
        attachments: [
            {
                filename: `MR-${receiptNumber}.pdf`,
                content: pdfBuffer,
            },
        ],
    });
}
