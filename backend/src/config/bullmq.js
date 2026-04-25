import { Queue } from "bullmq";
import { env } from "./env.js";

let emailQueue;

export function getQueueConnection() {
    return {
        host: env.REDIS_HOST,
        port: env.REDIS_PORT,
        username: env.REDIS_USERNAME || undefined,
        password: env.REDIS_PASSWORD || undefined,
    };
}

export function getEmailQueue() {
    if (!emailQueue) {
        emailQueue = new Queue(env.EMAIL_QUEUE, {
            connection: getQueueConnection(),
        });
    }

    return emailQueue;
}
