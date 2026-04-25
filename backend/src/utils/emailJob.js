/**
 * Helpers for moving email payloads across the queue without losing attachment data.
 * Buffers are serialized to base64 for transport and rehydrated by the consumer.
 */
export function serializeAttachments(attachments) {
    if (!attachments) return [];

    const list = Array.isArray(attachments) ? attachments : [attachments];

    return list
        .filter(Boolean)
        .map((attachment) => {
            if (!attachment?.content) return attachment;

            let contentBuffer = null;

            if (Buffer.isBuffer(attachment.content)) {
                contentBuffer = attachment.content;
            } else if (ArrayBuffer.isView(attachment.content)) {
                contentBuffer = Buffer.from(attachment.content);
            } else if (attachment.content instanceof ArrayBuffer) {
                contentBuffer = Buffer.from(attachment.content);
            } else if (
                typeof attachment.content === "object" &&
                attachment.content.type === "Buffer" &&
                Array.isArray(attachment.content.data)
            ) {
                contentBuffer = Buffer.from(attachment.content.data);
            }

            if (contentBuffer) {
                return {
                    ...attachment,
                    content: contentBuffer.toString("base64"),
                    encoding: "base64",
                };
            }
            return attachment;
        });
}

export function hydrateAttachments(attachments) {
    if (!attachments) return [];

    const list = Array.isArray(attachments) ? attachments : [attachments];

    return list
        .filter(Boolean)
        .map((attachment) => {
            if (attachment?.encoding === "base64" && attachment.content) {
                return {
                    ...attachment,
                    content: Buffer.from(attachment.content, "base64"),
                };
            }
            if (
                attachment?.content &&
                typeof attachment.content === "object" &&
                attachment.content.type === "Buffer" &&
                Array.isArray(attachment.content.data)
            ) {
                return {
                    ...attachment,
                    content: Buffer.from(attachment.content.data),
                };
            }
            return attachment;
        });
}
