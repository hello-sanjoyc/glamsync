import nodemailer from "nodemailer";
import { env } from "./env.js";

const SMTP = {
    HOST: env.SMTP_HOST || "smtp.zeptomail.in",
    PORT: env.SMTP_PORT || 587,
    USER: env.SMTP_USER || "emailapikey",
    PASSWORD:
        env.SMTP_PASS ||
        "PHtE6r0OFOG+2jUm+0dS46LtH5OlZ4orqek0KwUUtdxKCPQDHE1V/t1+kDTi/hZ/U6VKQPCcmY4+tumf4bjRd2q4NztLCWqyqK3sx/VYSPOZsbq6x00et1kbf0DZVYfsd9Ft1SbSutfcNA==",
    SECURE: false,
    FROM_EMAIL: env.FROM_EMAIL || "hello@glamsync.app",
    FROM_NAME: env.FROM_NAME || "GlamSync",
};

const transporter = nodemailer.createTransport({
    host: SMTP.HOST,
    port: SMTP.PORT,
    secure: SMTP.SECURE,
    auth: {
        user: SMTP.USER,
        pass: SMTP.PASSWORD,
    },
    name: "GlamSync",
});

/**
 * Send email with optional attachment(s).
 * @param {Object} options
 * @param {string|string[]} options.to - Recipient email(s)
 * @param {string} options.subject - Email subject
 * @param {string} [options.text] - Plain text content
 * @param {string} [options.html] - HTML content
 * @param {Array|Object} [options.attachments] - Single or multiple attachments (optional)
 * Each attachment object can be:
 *   { filename: 'invoice.pdf', path: '/path/to/file.pdf' }
 *   or { filename: 'invoice.pdf', content: <Buffer> }
 */
async function sendEmail({ to, subject, text, html, attachments }) {
    if (!to || !subject || (!text && !html)) {
        throw new Error(
            "Missing required fields: to, subject, and text/html are mandatory.",
        );
    }

    // Normalize attachments input
    let mailAttachments = [];
    if (attachments) {
        mailAttachments = Array.isArray(attachments)
            ? attachments
            : [attachments];
    }

    const mailOptions = {
        from: `<${SMTP.FROM_EMAIL}>`,
        to,
        subject,
        text,
        html,
        attachments: mailAttachments,
    };

    const info = await transporter.sendMail(mailOptions);
    return info;
}

export { SMTP, transporter, sendEmail };
