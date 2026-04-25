import { env } from "./env.js";
import { getEmailQueue } from "./bullmq.js";

export async function setupEmailQueues() {
    const queue = getEmailQueue();
    await queue.waitUntilReady();
    return queue;
}

export async function enqueueEmail(emailJob) {
    const queue = getEmailQueue();

    return queue.add("send-email", emailJob, {
        attempts: Number(env.MAX_RETRIES || 5),
        backoff: {
            type: "fixed",
            delay: Number(env.RETRY_DELAY_MS || 30000),
        },
        removeOnComplete: true,
        removeOnFail: false,
    });
}
