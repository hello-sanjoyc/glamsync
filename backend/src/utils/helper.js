import { DateTime } from "luxon"; // optional, can use native Date if you prefer
import { Op } from "sequelize";
import { Invoice } from "../models/Invoice.js";
import { Payment } from "../models/Payment.js";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export function capitalizeWords(str) {
    return str
        .toLowerCase()
        .split(" ")
        .filter(Boolean) // removes extra spaces
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

export async function generateInvoiceNumber(artistId, transaction) {
    const now = DateTime.now();
    const currentYear = now.year;
    const fyStartYear = now.month >= 4 ? currentYear : currentYear - 1;
    const fyEndYear = fyStartYear + 1;

    // Example: FY 2025–26 => "2526"
    const financialYearPart = `${String(fyStartYear).slice(-2)}${String(
        fyEndYear
    ).slice(-2)}`;

    const artistPart = String(artistId).padStart(6, "0");
    const prefix = `${financialYearPart}${artistPart}`;

    // Find max invoice number for that artist in current FY
    const maxNumber = await Invoice.max("number", {
        where: {
            artist_id: artistId,
            number: { [Op.like]: `${prefix}%` },
        },
        transaction,
    });

    let nextSerial = 1;
    if (maxNumber) {
        const suffix = String(maxNumber).slice(prefix.length);
        const lastSerial = parseInt(suffix, 10) || 0;
        nextSerial = lastSerial + 1;
    }

    // Serial: 4-digit number padded with zeros
    const serialPart = String(nextSerial).padStart(4, "0");

    return `${prefix}${serialPart}`;
}

export async function generateReceiptNumber(artistId, transaction) {
    const now = DateTime.now();
    const currentYear = now.year;
    const fyStartYear = now.month >= 4 ? currentYear : currentYear - 1;
    const fyEndYear = fyStartYear + 1;

    // Financial year format: last two digits of start year + last two digits of end year (e.g., 2526)
    const financialYearPart = `${String(fyStartYear).slice(-2)}${String(
        fyEndYear
    ).slice(-2)}`;

    const artistPart = String(artistId).padStart(6, "0");
    const prefix = `${financialYearPart}${artistPart}`;

    // Find the highest existing receipt for this artist in the current financial year
    const maxNumber = await Payment.max("receipt_no", {
        where: {
            artist_id: artistId,
            receipt_no: { [Op.like]: `${prefix}%` },
        },
        transaction,
    });

    let nextSerial = 1;
    if (maxNumber) {
        const suffix = String(maxNumber).slice(prefix.length);
        const lastSerial = parseInt(suffix, 10) || 0;
        nextSerial = lastSerial + 1;
    }

    const serialPart = String(nextSerial).padStart(4, "0"); // 4-digit serial
    return `${prefix}${serialPart}`;
}

export function formatMoney(amount, currency = "INR", locale = "en-IN") {
    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}

export function numberToCurrencyWords(amount, options = {}) {
    const { currencySymbol = "₹", mainUnit, subUnit } = options;

    // Auto-detect currency system (Indian or Western)
    const isINR = /₹|INR|Rs|रु/i.test(currencySymbol);
    const isWestern = /\$|USD|€|EUR|£|GBP|AUD|CAD/i.test(currencySymbol);

    const mainLabel =
        mainUnit || (isINR ? "Rupees" : isWestern ? "Dollars" : "Units");
    const subLabel =
        subUnit || (isINR ? "paise" : isWestern ? "cents" : "subunits");

    const ones = [
        "",
        "one",
        "two",
        "three",
        "four",
        "five",
        "six",
        "seven",
        "eight",
        "nine",
        "ten",
        "eleven",
        "twelve",
        "thirteen",
        "fourteen",
        "fifteen",
        "sixteen",
        "seventeen",
        "eighteen",
        "nineteen",
    ];
    const tens = [
        "",
        "",
        "twenty",
        "thirty",
        "forty",
        "fifty",
        "sixty",
        "seventy",
        "eighty",
        "ninety",
    ];

    function convert_hundred(n) {
        let word = "";
        if (n > 99) {
            word += ones[Math.floor(n / 100)] + " hundred ";
            n %= 100;
        }
        if (n > 19) word += tens[Math.floor(n / 10)] + " " + ones[n % 10];
        else word += ones[n];
        return word.trim();
    }

    // Indian numbering (crore/lakh)
    function convertINR(num) {
        if (num === 0) return "zero";
        const crore = Math.floor(num / 10000000);
        const lakh = Math.floor((num / 100000) % 100);
        const thousand = Math.floor((num / 1000) % 100);
        const hundred = Math.floor((num / 100) % 10);
        const rest = Math.floor(num % 100);
        let str = "";
        if (crore) str += convert_hundred(crore) + " crore ";
        if (lakh) str += convert_hundred(lakh) + " lakh ";
        if (thousand) str += convert_hundred(thousand) + " thousand ";
        if (hundred) str += ones[hundred] + " hundred ";
        if (rest) str += (str ? "and " : "") + convert_hundred(rest);
        return str.trim();
    }

    // Western numbering (thousand/million/billion)
    function convertWestern(num) {
        if (num === 0) return "zero";
        const thousands = ["", "thousand", "million", "billion", "trillion"];
        const parts = [];
        let i = 0;
        while (num > 0) {
            const chunk = num % 1000;
            if (chunk)
                parts.unshift(
                    convert_hundred(chunk) +
                        (thousands[i] ? " " + thousands[i] : "")
                );
            num = Math.floor(num / 1000);
            i++;
        }
        return parts.join(" ").trim();
    }

    const [mainPart, fractionPart] = amount.toString().split(".");
    const mainNum = parseInt(mainPart);
    const fractionNum = fractionPart
        ? parseInt(fractionPart.padEnd(2, "0"))
        : 0;

    const convert = isINR ? convertINR : convertWestern;
    let result = `${mainLabel} ${convert(mainNum)}`;
    if (fractionNum > 0) result += ` and ${convert(fractionNum)} ${subLabel}`;
    return result.charAt(0).toUpperCase() + result.slice(1) + " only";
}

export function getRandomCode(len = 6) {
    var char = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    var randomstring = "";

    for (var i = 0; i < len; i++) {
        var rnum = Math.floor(Math.random() * char.length);
        randomstring += char.substring(rnum, rnum + 1);
    }
    return randomstring;
}

export function calculateAge(dob) {
    if (!dob) return null;

    const birthDate = new Date(dob);
    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();

    const hasHadBirthdayThisYear =
        today.getMonth() > birthDate.getMonth() ||
        (today.getMonth() === birthDate.getMonth() &&
            today.getDate() >= birthDate.getDate());

    if (!hasHadBirthdayThisYear) {
        age -= 1;
    }

    return age;
}

export function getS3Client() {
    return new S3Client({
        region: "auto",
        endpoint: process.env.S3_ENDPOINT,
        credentials: {
            accessKeyId: process.env.S3_ACCESS_KEY_ID,
            secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
        },
        forcePathStyle: true,
    });
}

export async function getS3Url(filePath, signed = true) {
    if (signed) {
        const s3 = exports.getS3Client();

        const command = new GetObjectCommand({
            Bucket: process.env.S3_BUCKET,
            Key: filePath,
        });

        const signedUrl = await getSignedUrl(s3, command, {
            expiresIn: 60 * 15,
        });
        return signedUrl;
    } else {
        return process.env.S3_URL + "/" + filePath;
    }
}

export function getS3UrlToPrepend() {
    return process.env.S3_URL;
}

export function getImageUrl(pathOrUrl) {
    if (!pathOrUrl) return "";
    if (
        typeof pathOrUrl === "string" &&
        (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://"))
    ) {
        return pathOrUrl;
    }
    return process.env.S3_URL + "/" + pathOrUrl;
}
