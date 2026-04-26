import { Queue } from "bullmq";
import { env } from "./env.js";

let emailQueue;

export function getQueueConnection() {
    const connection = {
        host: env.REDIS_HOST,
        port: env.REDIS_PORT,
        username: env.REDIS_USERNAME || undefined,
        password: env.REDIS_PASSWORD || undefined,
        maxRetriesPerRequest: null,
    };

    if (env.REDIS_TLS) {
        connection.tls = {};
    }

    return connection;
}

export function getEmailQueue() {
    if (!emailQueue) {
        emailQueue = new Queue(env.EMAIL_QUEUE, {
            connection: getQueueConnection(),
        });
    }

    return emailQueue;
}
