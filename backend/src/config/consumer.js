import { env } from "./env.js";
import { Worker } from "bullmq";
import { transporter } from "./email.js";
import { getQueueConnection } from "./bullmq.js";
import { hydrateAttachments } from "../utils/emailJob.js";
import { logger } from "./logger.js";

let emailWorker;

export async function startEmailConsumer() {
    const connection = getQueueConnection();
    const queueName = env.EMAIL_QUEUE;

    logger.info(`Email consumer listening on queue: ${queueName}`);

    emailWorker = new Worker(
        queueName,
        async (job) => {
            const payload = job.data;

            if (!payload?.to || !payload?.subject || (!payload?.text && !payload?.html)) {
                throw new Error("Invalid email payload: missing fields");
            }

            const attachments = hydrateAttachments(payload.attachments);

            await transporter.sendMail({
                from: env.SMTP.FROM_EMAIL || process.env.MAIL_FROM,
                to: payload.to,
                subject: payload.subject,
                text: payload.text,
                html: payload.html,
                cc: payload.cc,
                bcc: payload.bcc,
                attachments,
            });
        },
        { connection }
    );

    emailWorker.on("failed", (job, err) => {
        const attempts = job?.attemptsMade ?? 0;
        const maxRetries = Number(env.MAX_RETRIES || 5);
        const to = job?.data?.to || "unknown";
        const subject = job?.data?.subject || "unknown";
        logger.error(
            `Email send failed (attempt ${attempts}/${maxRetries}) to ${to} subject "${subject}": ${err.message}`
        );
    });

    emailWorker.on("completed", (job) => {
        const to = job?.data?.to || "unknown";
        const subject = job?.data?.subject || "unknown";
        logger.info(
            `Email sent to ${to} subject "${subject}" (job ${job.id})`
        );
    });

    emailWorker.on("error", (err) => {
        logger.error(`Email worker error: ${err.message}`);
    });

    await emailWorker.waitUntilReady();

    return emailWorker;
}
