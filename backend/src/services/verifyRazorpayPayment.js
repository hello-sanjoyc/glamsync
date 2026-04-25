// services/verifyRazorpayPayment.js

import crypto from "crypto";
import env from "../config/env.js";

export function verifyRazorpayPayment(orderId, paymentId, signature) {
    const expected = crypto
        .createHmac("sha256", env.RAZORPAY_SECRET)
        .update(orderId + "|" + paymentId)
        .digest("hex");

    return expected === signature;
}
