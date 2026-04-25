import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import path from "path";
import { OAuth2Client } from "google-auth-library";
import { env } from "../config/env.js";
import { cache } from "../config/redis.js";
import { sequelize } from "../config/db.js";
import { logger } from "../config/logger.js";
import oauth2Client from "../config/googleOAuthClient.js";
import { Op } from "sequelize";
import { DateTime } from "luxon";

import { Artist } from "../models/Artist.js";
import { Subscription } from "../models/Subscription.js";
import { SubscriptionHistory } from "../models/SubscriptionHistory.js";
import { Plan } from "../models/Plan.js";
import { PlanFeature } from "../models/PlanFeature.js";
import { Service } from "../models/Service.js";
import { Addon } from "../models/Addon.js";

import { convertTrialToPaid } from "../services/convertTrialToPaid.js";
import { verifyRazorpayPayment } from "../services/verifyRazorpayPayment.js";
import { renewSubscription } from "../services/renewSubscription.js";
import { upgradeSubscription } from "../services/upgradeSubscription.js";
import {
    sendWelcomeEmail,
    sendRenewalEmail,
    sendUpgradeEmail,
} from "../services/emailService.js";

import { resizeUploadedImages } from "../middleware/uploadMedia.js";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getRandomCode, getS3Client, getImageUrl } from "../utils/helper.js";

import { formatReadableDate, nowInTZ, toUTC } from "../utils/timezone.js";

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

// Helper to create JWT token
const generateToken = (artist) => {
    return jwt.sign({ id: artist.id, email: artist.email }, env.JWT_SECRET, {
        expiresIn: env.JWT_EXPIRES || "1d",
    });
};

const fetchArtistPlanName = async (artistId) => {
    try {
        const subscription = await Subscription.findOne({
            where: { artist_id: artistId },
            include: [
                {
                    model: Plan,
                    as: "plan",
                    attributes: ["name"],
                },
            ],
            order: [["created_at", "DESC"]],
        });
        return subscription?.plan?.name || null;
    } catch (err) {
        logger.error(`Failed to fetch plan for artist ${artistId}:`, err);
        return null;
    }
};

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register artist (Google or Email) + Create default subscription (trial)
 * @access  Public
 */
export const register = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const {
            artist_name,
            artist_email,
            artist_password,
            artist_phone,
            artist_brand_name,
            artist_logo_url,
            artist_timezone,
            artist_utc_offset,
            artist_country_calling_code,
            artist_tax_percent,
            artist_address_line1,
            artist_address_line2,
            artist_city,
            artist_state,
            artist_postal_code,
            artist_country,
            artist_googleToken,
            plan_id,
            billing_cycle,
        } = req.body;

        if (!artist_email)
            return res.status(400).json({ message: "Email is required" });

        const existing = await Artist.findOne({
            where: { email: artist_email },
        });
        if (existing)
            return res.status(400).json({ message: "Profile already exists" });

        const timezone = artist_timezone || "Asia/Kolkata";

        let artistData = {};

        // --- Google Registration ---
        if (artist_googleToken) {
            const ticket = await googleClient.verifyIdToken({
                idToken: artist_googleToken,
                audience: env.GOOGLE_CLIENT_ID,
            });
            const payload = ticket.getPayload();

            artistData = {
                name: payload.name || "New Artist",
                email: payload.email,
                isd_code: artist_country_calling_code || "+91",
                phone: artist_phone || null,
                brand_name: artist_brand_name || null,
                logo_url: payload.picture || null,
                password_hash: await bcrypt.hash(
                    payload.sub + env.JWT_SECRET,
                    10
                ),
                timezone,
                utc_offset: artist_utc_offset || "+0530",
                tax_percent: artist_tax_percent || 0.0,
                address_line1: artist_address_line1 || null,
                address_line2: artist_address_line2 || null,
                city: artist_city || null,
                state: artist_state || null,
                postal_code: artist_postal_code || null,
                country: artist_country || "IN",
            };
        }

        // --- Email Registration ---
        else {
            if (!artist_password)
                return res.status(400).json({ message: "Password required" });

            artistData = {
                name: artist_name || "New Artist",
                email: artist_email,
                isd_code: artist_country_calling_code || "+91",
                phone: artist_phone || null,
                brand_name: artist_brand_name || null,
                logo_url: artist_logo_url || null,
                password_hash: await bcrypt.hash(artist_password, 10),
                timezone,
                utc_offset: artist_utc_offset || "+0530",
                tax_percent: artist_tax_percent || 0.0,
                address_line1: artist_address_line1 || null,
                address_line2: artist_address_line2 || null,
                city: artist_city || null,
                state: artist_state || null,
                postal_code: artist_postal_code || null,
                country: artist_country || "IN",
            };
        }

        const artist = await Artist.create(artistData, { transaction: t });

        // -------------------------------------------
        // SUBSCRIPTION CREATION WITH 30-DAY TRIAL
        // -------------------------------------------

        const planIdToAssign = plan_id || "starter";

        const plan = await Plan.findOne({
            where: { id: planIdToAssign },
        });

        if (!plan) {
            await t.rollback();
            return res.status(400).json({ message: "Invalid plan selected" });
        }

        // Trial start in artist timezone: today at 00:00:01
        const trialStart = nowInTZ(timezone)
            .startOf("day")
            .plus({ seconds: 1 });

        // Trial end: 30 days later, end of day (23:59:59)
        const trialEnd = trialStart.plus({ days: 30 }).endOf("day");

        const subscription = await Subscription.create(
            {
                artist_id: artist.id,
                plan_id: plan.id,
                billing_cycle: billing_cycle || "monthly",

                original_start_date: toUTC(trialStart),
                plan_start_date: toUTC(trialStart),

                cycle_start_date: toUTC(trialStart),
                cycle_end_date: toUTC(trialEnd),

                renewal_status: "trial",
                is_active: 1,
            },
            { transaction: t }
        );

        await SubscriptionHistory.create(
            {
                artist_id: artist.id,
                subscription_id: subscription.id,
                plan_id: plan.id,
                billing_cycle: billing_cycle || "monthly",
                original_start_date: toUTC(trialStart),
                plan_start_date: toUTC(trialStart),
                cycle_start_date: toUTC(trialStart),
                cycle_end_date: toUTC(trialEnd),
                renewal_status: "trial",
                is_active: 1,
            },
            { transaction: t }
        );

        await t.commit();

        // Send Welcome Email
        try {
            await sendWelcomeEmail({ artist, plan });
        } catch (emailErr) {
            logger.error(
                `Failed to send welcome email to ${artist_email}`,
                emailErr
            );
        }

        const token = generateToken(artist);

        return res.status(201).json({
            message: "Registration successful - Trial Activated",
            artist: {
                id: artist.id,
                name: artist.name,
                email: artist.email,
                handle: artist.handle,
                logo_url: artist.logo_url,
                plan_name: plan.name,
            },
            token,
        });
    } catch (err) {
        await t.rollback();
        logger.error("Registration Error:", err);
        return res.status(500).json({
            message: "Registration failed",
            details: err.message,
        });
    }
};

/**
 * @route   POST /api/v1/auth/login
 * @desc    Login artist (Email or Google)
 * @access  Public
 */
export const login = async (req, res) => {
    try {
        const { email, password, googleToken } = req.body;

        // GOOGLE LOGIN FLOW
        if (googleToken) {
            const ticket = await googleClient.verifyIdToken({
                idToken: googleToken,
                audience: env.GOOGLE_CLIENT_ID,
            });

            const payload = ticket.getPayload();
            const googleEmail = payload.email;

            const artist = await Artist.findOne({
                where: { email: googleEmail },
            });
            if (!artist) {
                logger.warn(
                    `Google login failed — artist not found: ${googleEmail}`
                );
                return res.status(404).json({
                    error: "Artist not found. Please register first.",
                });
            }

            const planName = await fetchArtistPlanName(artist.id);
            const token = generateToken(artist);
            logger.info(`Google login successful for ${googleEmail}`);

            return res.json({
                message: "Google login successful",
                artist: {
                    id: artist.id,
                    name: artist.name,
                    email: artist.email,
                    handle: artist.handle,
                    logo_url: artist.logo_url,
                    plan_name: planName,
                },
                token,
            });
        }

        // EMAIL LOGIN FLOW
        if (!email || !password) {
            return res
                .status(400)
                .json({ message: "Email and password are required" });
        }

        const artist = await Artist.findOne({ where: { email } });
        if (!artist) {
            logger.warn(`Login failed — artist not found: ${email}`);
            return res.status(404).json({ message: "Profile not found" });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            artist.password_hash
        );
        if (!isPasswordValid) {
            logger.warn(`Login failed — invalid password for: ${email}`);
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const planName = await fetchArtistPlanName(artist.id);
        const token = generateToken(artist);
        logger.info(`Email login successful for ${email}`);

        return res.json({
            message: "Login successful",
            artist: {
                id: artist.id,
                name: artist.name,
                email: artist.email,
                handle: artist.handle,
                logo: artist.logo_url,
                plan_name: planName,
            },
            token,
        });
    } catch (err) {
        logger.error("Login Error:", err);
        return res
            .status(500)
            .json({ message: "Login failed", details: err.message });
    }
};

/**
 * @route   GET /api/v1/auth/profile
 * @desc    Get logged-in artist profile + subscription + plan details
 * @access  Protected (requires valid JWT)
 */
export const profile = async (req, res) => {
    try {
        const artistReq = req.user;
        const artistId = req.user?.id;

        if (!artistReq) {
            return res
                .status(401)
                .json({ error: "Unauthorized access. Please log in again." });
        }

        // Check Redis Cache first
        const cacheKey = `artist:${artistId}`;
        const cached = await cache.get(cacheKey);
        if (cached) {
            logger.info(`Cache hit for artist profile ${artistId}`);
            return res.status(200).json(JSON.parse(cached));
        }

        // Fetch latest artist record to ensure we have OAuth tokens
        const artist = await Artist.findByPk(artistId);

        // Fetch latest subscription with plan details
        const subscription = await Subscription.findOne({
            where: { artist_id: artist.id },
            include: [
                {
                    model: Plan,
                    as: "plan",
                    attributes: [
                        "id",
                        "name",
                        "currency",
                        "price_monthly",
                        "price_yearly",
                        "max_services",
                        "max_bookings_month",
                        "max_posts_month",
                        "calendar_level",
                        "notifications_level",
                        "google_calendar",
                        "invoice_branding",
                        "invoice_auto_reminders",
                        "analytics_basic",
                        "analytics_advanced",
                        "phone_support",
                        "email_support_level",
                        "data_retention_years",
                        "is_active",
                    ],
                    include: [
                        {
                            model: PlanFeature,
                            attributes: [
                                "id",
                                "feature_name",
                                "feature_value",
                                "sort_order",
                                "is_active",
                            ],
                            where: { is_active: 1 },
                            required: false,
                        },
                    ],
                },
            ],
            order: [["created_at", "DESC"]],
        });

        // Fetch artist services and addons
        const [services, addons] = await Promise.all([
            Service.findAll({
                where: { artist_id: artist.id },
                order: [["name", "ASC"]],
                raw: true,
            }),
            Addon.findAll({
                where: { artist_id: artist.id },
                order: [["name", "ASC"]],
                raw: true,
            }),
        ]);

        const response = {
            message: "Profile fetched successfully",
            artist: {
                id: artist.id,
                name: artist.name,
                email: artist.email,
                isd_code: artist.isd_code,
                phone: artist.phone,
                brand_name: artist.brand_name,
                logo_url: artist.logo_url ? getImageUrl(artist.logo_url) : null,
                timezone: artist.timezone,
                tax_percent: artist.tax_percent,
                address_line1: artist.address_line1,
                address_line2: artist.address_line2,
                city: artist.city,
                state: artist.state,
                postal_code: artist.postal_code,
                country: artist.country,
                google_calendar_connected: Boolean(
                    artist.google_calendar_token
                ),
                created_at: artist.created_at,
                updated_at: artist.updated_at,
            },
            subscription: subscription
                ? {
                      id: subscription.id,
                      plan_id: subscription.plan_id,
                      billing_cycle: subscription.billing_cycle,
                      original_start_date: formatReadableDate(
                          subscription.original_start_date,
                          artist.timezone
                      ),
                      plan_start_date: formatReadableDate(
                          subscription.plan_start_date,
                          artist.timezone
                      ),
                      cycle_start_date: formatReadableDate(
                          subscription.cycle_start_date,
                          artist.timezone
                      ),
                      cycle_end_date: formatReadableDate(
                          subscription.cycle_end_date,
                          artist.timezone
                      ),
                      renewal_status: subscription.renewal_status,
                      created_at: subscription.created_at,
                      updated_at: subscription.updated_at,
                      plan: subscription.plan
                          ? {
                                id: subscription.plan.id,
                                name: subscription.plan.name,
                                currency: subscription.plan.currency,
                                price_monthly: subscription.plan.price_monthly,
                                price_yearly: subscription.plan.price_yearly,
                                max_services: subscription.plan.max_services,
                                max_bookings_month:
                                    subscription.plan.max_bookings_month,
                                max_posts_month:
                                    subscription.plan.max_posts_month,
                                calendar_level:
                                    subscription.plan.calendar_level,
                                notifications_level:
                                    subscription.plan.notifications_level,
                                google_calendar:
                                    subscription.plan.google_calendar,
                                invoice_branding:
                                    subscription.plan.invoice_branding,
                                invoice_auto_reminders:
                                    subscription.plan.invoice_auto_reminders,
                                analytics_basic:
                                    subscription.plan.analytics_basic,
                                analytics_advanced:
                                    subscription.plan.analytics_advanced,
                                phone_support: subscription.plan.phone_support,
                                email_support_level:
                                    subscription.plan.email_support_level,
                                data_retention_years:
                                    subscription.plan.data_retention_years,
                                is_active: subscription.plan.is_active,
                                features: Array.isArray(
                                    subscription.plan.PlanFeatures
                                )
                                    ? subscription.plan.PlanFeatures.map(
                                          (feat) => ({
                                              id: feat.id,
                                              feature_name: feat.feature_name,
                                              feature_value: feat.feature_value,
                                              sort_order: feat.sort_order,
                                              is_active: feat.is_active,
                                          })
                                      )
                                    : [],
                            }
                          : null,
                  }
                : null,
            services,
            addons,
            timestamp: DateTime.utc().toISO(),
        };

        // Cache for 30 minutes
        await cache.set(cacheKey, JSON.stringify(response), 1800);
        logger.info(`Set cache for artist profile ${artistId}`);

        return res.status(200).json(response);
    } catch (err) {
        console.error("Profile fetch error:", err);
        return res.status(500).json({
            error: "Failed to fetch profile",
            details: err.message,
        });
    }
};

/**
 * @route   PUT /api/v1/auth/profile
 * @desc    Edit logged-in artist profile
 * @access  Protected (requires valid JWT)
 */
export const editProfile = async (req, res) => {
    try {
        const artist = req.user;
        const artistId = req.user?.id;
        if (!artist) {
            return res
                .status(401)
                .json({ error: "Unauthorized access. Please log in again." });
        }
        const {
            name,
            brand_name,
            tax_percent,
            address_line1,
            address_line2,
            city,
            state,
            postal_code,
        } = req.body;
        const existingArtist = await Artist.findOne({
            where: { id: artist.id },
        });

        if (!existingArtist) {
            return res.status(404).json({ message: "Artist not found" });
        }

        existingArtist.name = name || existingArtist.name;
        existingArtist.brand_name = brand_name || existingArtist.brand_name;
        existingArtist.tax_percent =
            tax_percent !== undefined
                ? tax_percent
                : existingArtist.tax_percent;
        existingArtist.address_line1 =
            address_line1 || existingArtist.address_line1;
        existingArtist.address_line2 =
            address_line2 || existingArtist.address_line2;
        existingArtist.city = city || existingArtist.city;
        existingArtist.state = state || existingArtist.state;
        existingArtist.postal_code = postal_code || existingArtist.postal_code;

        await existingArtist.save();

        // Invalidate cache
        const cacheKey = `artist:${artistId}`;
        await cache.del(cacheKey);
        logger.info(`Invalidated cache for artist profile ${artistId}`);

        logger.info(`Profile updated successfully for ${artist.email}`);

        return res.json({
            message: "Profile updated successfully",
            artist: {
                id: existingArtist.id,
                name: existingArtist.name,
                email: existingArtist.email,
                isd_code: existingArtist.isd_code,
                phone: existingArtist.phone,
                brand_name: existingArtist.brand_name,
                logo_url: existingArtist.logo_url,
                timezone: existingArtist.timezone,
                tax_percent: existingArtist.tax_percent,
                address_line1: existingArtist.address_line1,
                address_line2: existingArtist.address_line2,
                city: existingArtist.city,
                state: existingArtist.state,
                postal_code: existingArtist.postal_code,
                country: existingArtist.country,
            },
        });
    } catch (err) {
        logger.error("Edit Profile Error:", err);
        return res.status(500).json({
            message: "Failed to update profile",
            details: err.message,
        });
    }
};

/**
 * @route   GET /api/v1/auth/change-password
 * @desc    Change password for logged-in artist
 * @access  Protected (requires valid JWT)
 */
export const changePassword = async (req, res) => {
    try {
        const artist = req.user;
        const { new_password } = req.body;
        if (!artist) {
            return res
                .status(401)
                .json({ error: "Unauthorized access. Please log in again." });
        }

        if (!new_password) {
            return res.status(400).json({
                message: "New password is required",
            });
        }
        const existingArtist = await Artist.findOne({
            where: { id: artist.id },
        });
        if (!existingArtist) {
            return res.status(404).json({ message: "Artist not found" });
        }

        const newHashedPassword = await bcrypt.hash(new_password, 10);
        existingArtist.password_hash = newHashedPassword;
        await existingArtist.save();
        logger.info(`Password changed successfully for ${artist.email}`);
        return res.json({ message: "Password changed successfully" });
    } catch (err) {
        logger.error("Change Password Error:", err);
        return res.status(500).json({
            message: "Failed to change password",
            details: err.message,
        });
    }
};

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Logout artist by blacklisting JWT token
 * @access  Protected (requires valid JWT)
 */
export const logout = async (req, res) => {
    try {
        const token = req.token;
        const decoded = jwt.decode(token);
        const exp = decoded.exp;
        const now = Math.floor(Date.now() / 1000);
        const ttl = exp - now;
        if (ttl > 0) {
            await cache.set(`blacklist_token:${token}`, "blacklisted", ttl);
        }

        logger.info(`Logout successful for ${decoded.email}`);
        return res.json({ message: "Logout successful" });
    } catch (err) {
        logger.error("Logout Error:", err);
        return res
            .status(500)
            .json({ message: "Logout failed", details: err.message });
    }
};

/**
 * @route   POST /api/v1/auth/changeAvatar
 * @desc    Change avatar / upload media for logged-in artist
 * @access  Protected (requires valid JWT)
 */
export const changeAvatar = async (req, res) => {
    try {
        const artist = req.user;
        const artistId = req.user?.id;
        if (!artist) {
            return res
                .status(401)
                .json({ error: "Unauthorized access. Please log in again." });
        }

        const context = req.body.context;
        let files = req.files || [];
        files = await resizeUploadedImages(files, context);

        if (!files.length) {
            return res.status(400).json({
                message: "No files were uploaded",
            });
        }

        const s3 = getS3Client();
        const basePath = `partners/${artistId}`;
        let filePath = `${basePath}/${context}`;
        let fileNameBase = crypto
            .createHash("md5")
            .update(String(artistId), "utf8")
            .digest("hex");

        const uploaded = [];
        const now = DateTime.utc(); // UTC timestamp

        for (let index = 0; index < files.length; index++) {
            const file = files[index];
            const randomSuffix = getRandomCode(7).toLowerCase();
            const ext = path.extname(file.originalname);

            let fileName;
            if (context === "studio") {
                fileName = `studio_${index + 1}${ext}`;
            } else if (context === "gallery") {
                fileName = `${now.toFormat(
                    "yyyyLLddHHmmss"
                )}-${randomSuffix}${ext}`;
            } else {
                fileName = `${fileNameBase}${ext}`;
            }

            const s3Key = `${filePath}/${fileName}`;
            const fileUrl = `${env.STORAGE.S3_URL}/${s3Key}`;

            const params = {
                Bucket: env.STORAGE.S3_BUCKET,
                Key: s3Key,
                Body: file.buffer,
                ContentType: file.mimetype,
                ACL: "public-read",
            };

            await s3.send(new PutObjectCommand(params));

            uploaded.push({
                originalname: file.originalname,
                filePath: s3Key,
                fileUrl,
                mimetype: file.mimetype,
            });
        }

        // DB updates based on context
        if (uploaded.length) {
            if (context === "avatar") {
                await Artist.update(
                    {
                        logo_url: uploaded[0].filePath,
                        updated_at: now.toJSDate(), // UTC
                    },
                    { where: { id: artistId } }
                );
            }

            // You can fill in studio/service/gallery specific DB writes here
        }

        return res.status(200).json({
            message: "Media uploaded successfully",
            uploaded,
        });
    } catch (err) {
        logger.error("Upload Error:", err);
        return res
            .status(500)
            .json({ message: "Media upload failed", details: err.message });
    }
};

/**
 * @route   POST /api/v1/auth/renew-plan
 * @desc    Renew subscription plan for logged-in artist
 * @access  Protected (requires valid JWT)
 */
export const renewMyPlan = async (req, res) => {
    try {
        const artistReq = req.user;
        const artistId = req.user.id;
        const billingCycleInput =
            typeof req.body?.billing_cycle === "string"
                ? req.body.billing_cycle.toLowerCase()
                : null;

        // NOTE: your Razorpay verification is commented out. If you re-enable,
        // keep it as-is; it's independent of timezone.

        // Renew subscription (trial → paid OR active → new cycle)
        const result = await renewSubscription(artistReq, billingCycleInput);

        if (result?.error) {
            return res.status(400).json(result);
        }

        if (result.mode === "active_no_renewal") {
            return res.status(200).json({
                error: false,
                message: result.message,
                subscription: result.subscription,
            });
        }

        // Invalidate cache
        const cacheKey = `artist:${artistId}`;
        await cache.del(cacheKey);

        // Email notification
        try {
            const artist = await Artist.findByPk(artistId);
            const subscription = result.subscription;
            const plan = subscription.plan;

            const tz = artist.timezone || "Asia/Kolkata";

            const cycleStartDT = DateTime.fromJSDate(
                subscription.cycle_start_date,
                { zone: "utc" }
            ).setZone(tz);

            const cycleEndDT = DateTime.fromJSDate(
                subscription.cycle_end_date,
                { zone: "utc" }
            ).setZone(tz);

            const startStr = cycleStartDT.toFormat("dd LLL yyyy");
            const endStr = cycleEndDT.toFormat("dd LLL yyyy");

            let subject;
            let introText;

            if (result.mode === "trial_to_paid") {
                subject = "Your plan is now active";
                introText = `Your trial has been successfully upgraded to an active paid plan "${plan.name}".`;
            } else {
                subject = "Your plan has been renewed";
                introText = `Your subscription plan "${plan.name}" has been renewed successfully.`;
            }

            await sendRenewalEmail({
                artist,
                plan,
                introText,
                startStr,
                endStr,
                subject,
            });
        } catch (emailErr) {
            logger.error(
                `Failed to send plan renewal email to artist ${artistId}`,
                emailErr
            );
        }

        return res.status(200).json({
            error: false,
            message: result.message,
            subscription: result.subscription,
        });
    } catch (err) {
        logger.error("Renew plan error:", err);
        return res.status(500).json({
            error: true,
            message: "Unable to renew plan.",
            error: err.message,
        });
    }
};

/**
 * @route   POST /api/v1/auth/subscription/status
 * @desc    Plan Expiring Soon for logged-in artist
 * @access  Protected (requires valid JWT)
 */
export const getSubscriptionStatus = async (req, res) => {
    try {
        const artistId = req.user.id;
        const artist = req.user;

        const subscription = await Subscription.findOne({
            include: ["plan"],
            where: {
                artist_id: artistId,
                renewal_status: { [Op.in]: ["trial", "active"] },
            },
        });

        if (!subscription) {
            return res.json({
                show_banner: false,
                status: "no_subscription",
            });
        }

        const tz = artist.timezone || "Asia/Kolkata";

        // Convert DB UTC dates → artist timezone
        const now = nowInTZ(tz).startOf("day");

        const cycleEnd = DateTime.fromJSDate(subscription.cycle_end_date, {
            zone: "utc",
        }).setZone(tz);
        const cycleStart = DateTime.fromJSDate(subscription.cycle_start_date, {
            zone: "utc",
        }).setZone(tz);

        // ms diff in days (ceil)
        const diffDays = cycleEnd.endOf("day").diff(now, "days").days;
        const daysLeft = Math.ceil(diffDays);

        let showBanner = false;
        let bannerMessage = null;
        let bannerType = "warning";

        // If next cycle somehow scheduled in future (safety)
        const hasFutureCycle = cycleStart.startOf("day") > now;
        if (hasFutureCycle) {
            return res.json({
                show_banner: false,
                banner_message: null,
                banner_type: null,
                days_left: daysLeft,
                renewal_status: subscription.renewal_status,
                plan_id: subscription.plan_id,
                reason: "future_cycle_present",
            });
        }

        // EXPIRED
        if (daysLeft < 0) {
            showBanner = true;
            bannerType = "expired";
            bannerMessage =
                "Your subscription has expired. Renew now to continue using all features.";
        } else if (daysLeft <= 7 && daysLeft >= 0) {
            // EXPIRING SOON
            showBanner = true;
            bannerType = "warning";

            if (subscription.renewal_status === "trial") {
                bannerMessage =
                    daysLeft === 0
                        ? "Your trial expires today. Activate your plan to continue."
                        : `Your trial will expire in ${daysLeft} day(s). Activate your plan to continue.`;
            } else {
                bannerMessage =
                    daysLeft === 0
                        ? "Your plan expires today. Renew now."
                        : `Your plan will expire in ${daysLeft} day(s). Renew now.`;
            }
        }

        return res.status(200).json({
            show_banner: showBanner,
            banner_message: bannerMessage,
            banner_type: bannerType,
            days_left: daysLeft,
            renewal_status: subscription.renewal_status,
            plan_id: subscription.plan_id,
            plan: subscription.plan,
        });
    } catch (err) {
        return res.status(500).json({
            error: true,
            message: "Failed to fetch subscription status",
        });
    }
};

/**
 * @route   POST /api/v1/auth/upgrade-plan
 * @desc    Upgrade subscription plan for logged-in artist
 * @access  Protected (requires valid JWT)
 */
export const upgradeMyPlan = async (req, res) => {
    try {
        const artistReq = req.user;
        const artistId = req.user.id;
        const { plan_id, billing_cycle } = req.body;
        if (!plan_id) {
            return res
                .status(400)
                .json({ message: "Plan is required for upgrade" });
        }
        // Upgrade subscription
        const result = await upgradeSubscription(
            artistReq,
            plan_id,
            billing_cycle
        );
        if (result?.error) {
            return res.status(400).json(result);
        }

        // Invalidate cache
        const cacheKey = `artist:${artistId}`;
        await cache.del(cacheKey);

        // Email notification
        try {
            const artist = await Artist.findByPk(artistId);
            const subscription = result.subscription;
            const plan = subscription.plan;

            const tz = artist.timezone || "Asia/Kolkata";

            const cycleStartDT = DateTime.fromJSDate(
                subscription.cycle_start_date,
                { zone: "utc" }
            ).setZone(tz);

            const cycleEndDT = DateTime.fromJSDate(
                subscription.cycle_end_date,
                { zone: "utc" }
            ).setZone(tz);

            const startStr = cycleStartDT.toFormat("dd LLL yyyy");
            const endStr = cycleEndDT.toFormat("dd LLL yyyy");

            const subject = "Your plan is upgraded";
            const introText = `Your subscription plan has been successfully upgraded to "${plan.name}"`;

            await sendUpgradeEmail({
                artist,
                plan,
                introText,
                startStr,
                endStr,
                subject,
            });
        } catch (emailErr) {
            logger.error(
                `Failed to send plan upgrade email to artist ${artistId}`,
                emailErr
            );
        }

        return res.status(200).json({
            error: false,
            message: result.message,
            subscription: result.subscription,
        });
    } catch (err) {
        logger.error("Upgrade plan error:", err);
        return res.status(500).json({
            error: true,
            message: "Unable to upgrade plan.",
            error: err.message,
        });
    }
};

export const googleAuthenticate = async (req, res) => {
    try {
        const artist = req.user;
        if (!artist) {
            return res
                .status(401)
                .json({ error: "Unauthorized access. Please log in again." });
        }

        const redirectTarget =
            req.query.redirect || env.FRONTEND_URL || env.BASE_URL;

        const authUrl = oauth2Client.generateAuthUrl({
            access_type: "offline",
            scope: ["https://www.googleapis.com/auth/calendar.events"],
            prompt: "consent",
            state: JSON.stringify({
                artistId: artist.id,
                redirect: redirectTarget,
            }),
        });

        const wantsJson =
            req.headers.accept?.includes("application/json") ||
            req.query.response === "json";

        if (wantsJson) {
            return res.status(200).json({ url: authUrl });
        }

        return res.redirect(authUrl);
    } catch (err) {
        logger.error("Google Authenticate Error:", err);
        return res.status(500).json({
            message: "Failed to initiate Google authentication",
            details: err.message,
        });
    }
};

export const googleAuthenticateCallback = async (req, res) => {
    try {
        /* const artist = req.user;
        if (!artist) {
            return res
                .status(401)
                .json({ error: "Unauthorized access. Please log in again." });
        }
 */
        const code = req.query.code;
        const state = req.query.state ? JSON.parse(req.query.state) : null;
        if (!code || !state) {
            return res
                .status(400)
                .json({ error: "Invalid request parameters" });
        }

        const { tokens } = await oauth2Client.getToken(code);

        // Save tokens to artist profile
        await Artist.update(
            {
                google_calendar_token: JSON.stringify(tokens),
            },
            { where: { id: state.artistId } }
        );

        const cacheKey = `artist:${state.artistId}`;
        await cache.del(cacheKey);

        logger.info("Google Calendar connected for artist");
        const redirectTarget =
            (state && state.redirect) || env.FRONTEND_URL || env.BASE_URL;
        const successUrl = new URL(redirectTarget);
        successUrl.searchParams.set("googleCalendar", "connected");
        return res.redirect(successUrl.toString());
    } catch (err) {
        logger.error("Google Authenticate Callback Error:", err);
        const redirectTarget = env.FRONTEND_URL || env.BASE_URL;
        const errorUrl = new URL(redirectTarget);
        errorUrl.searchParams.set("googleCalendar", "error");
        return res.redirect(errorUrl.toString());
    }
};
