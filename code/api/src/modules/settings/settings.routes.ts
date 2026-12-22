import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { SettingsRepository } from './settings.repository.js';
import { BusinessesRepository } from './businesses.repository.js';
import { UsersRepository } from '../_shared/users/users.repository.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import { authenticate } from '../../middlewares/authenticate.js';
import { successResponse } from '../../common/responses/envelope.js';
import { AppError } from '../../common/errors/app-error.js';
import { hashPassword, verifyPasswordTimingSafe } from '../../common/security/password.js';
import {
  bookingPrefsSchema,
  notificationPrefsSchema,
  paymentSettingsSchema,
  changePasswordSchema,
  type BookingPrefsBody,
  type NotificationPrefsBody,
  type PaymentSettingsBody,
  type ChangePasswordBody,
} from './settings.schema.js';

const repo = new SettingsRepository(db);
const businessesRepo = new BusinessesRepository(db);
const usersRepo = new UsersRepository(db);

// Mirrors the column defaults in db/schema/settings.ts. The online-booking
// flags default to false: there is no client-facing booking page yet, so a
// business that has never saved settings should not be shown that feature as
// already on.
const DEFAULT_BOOKING_PREFS = {
  bookingLeadTimeMinutes: 30,
  bookingMaxAdvanceDays: 60,
  cancellationWindowHours: 24,
  allowOnlineBooking: false,
  allowOnlineRescheduling: false,
  allowOnlineCancellation: false,
  slotStartTime: '08:00',
  slotEndTime: '20:00',
};

const DEFAULT_NOTIF_PREFS = {
  newBookingAlerts: true,
  appointmentReminders: true,
  paymentUpdates: true,
  weeklySummary: false,
  reminderHoursBefore: [24, 2],
};

function toBookingPrefsResponse(s: { bookingLeadTimeMinutes: number; bookingMaxAdvanceDays: number; cancellationWindowHours: number; allowOnlineBooking: boolean; allowOnlineRescheduling: boolean; allowOnlineCancellation: boolean; bookingSettings?: Record<string, unknown> | null }) {
  const bs = (s.bookingSettings ?? {}) as Record<string, string>;
  return {
    bookingLeadTimeMinutes: s.bookingLeadTimeMinutes,
    bookingMaxAdvanceDays: s.bookingMaxAdvanceDays,
    cancellationWindowHours: s.cancellationWindowHours,
    allowOnlineBooking: s.allowOnlineBooking,
    allowOnlineRescheduling: s.allowOnlineRescheduling,
    allowOnlineCancellation: s.allowOnlineCancellation,
    slotStartTime: bs.slotStartTime ?? DEFAULT_BOOKING_PREFS.slotStartTime,
    slotEndTime: bs.slotEndTime ?? DEFAULT_BOOKING_PREFS.slotEndTime,
  };
}

function toNotifPrefsResponse(s: { notificationPreferences?: Record<string, unknown> | null; reminderHoursBefore: number[] }) {
  const prefs = (s.notificationPreferences ?? {}) as Record<string, boolean>;
  return {
    newBookingAlerts: prefs.newBookingAlerts ?? DEFAULT_NOTIF_PREFS.newBookingAlerts,
    appointmentReminders: prefs.appointmentReminders ?? DEFAULT_NOTIF_PREFS.appointmentReminders,
    paymentUpdates: prefs.paymentUpdates ?? DEFAULT_NOTIF_PREFS.paymentUpdates,
    weeklySummary: prefs.weeklySummary ?? DEFAULT_NOTIF_PREFS.weeklySummary,
    reminderHoursBefore: s.reminderHoursBefore ?? DEFAULT_NOTIF_PREFS.reminderHoursBefore,
  };
}

function toPaymentResponse(s: { taxEnabled: boolean; taxPercentage: number; paymentSettings?: Record<string, unknown> | null }, b: { currency: string }) {
  const ps = (s.paymentSettings ?? {}) as Record<string, unknown>;
  return {
    currency: b.currency,
    taxEnabled: s.taxEnabled,
    taxPercentage: s.taxPercentage,
    acceptOnlinePayments: (ps.acceptOnlinePayments as boolean) ?? false,
    sendPaymentReceipts: (ps.sendPaymentReceipts as boolean) ?? true,
    paymentTerms: (ps.paymentTerms as string | undefined) ?? null,
    cancellationPolicy: (ps.cancellationPolicy as string | undefined) ?? null,
  };
}

const settingsRoutes: FastifyPluginAsync = async (fastify) => {
  // ── Business Profile ───────────────────────────────────────────────────
  fastify.get(
    '/settings/business',
    { preHandler: authenticatedTenant() },
    async (request, reply) => {
      const business = await businessesRepo.findById(request.businessId!);
      if (!business) throw AppError.notFound('BUSINESS_NOT_FOUND', 'Business not found');
      reply.status(200).send(successResponse(business, request.requestId));
    },
  );

  // ── Booking Preferences ────────────────────────────────────────────────
  fastify.get(
    '/settings/booking',
    { preHandler: authenticatedTenant() },
    async (request, reply) => {
      const s = await repo.getForBusiness(request.businessId!);
      const prefs = s ? toBookingPrefsResponse(s) : DEFAULT_BOOKING_PREFS;
      reply.status(200).send(successResponse(prefs, request.requestId));
    },
  );

  fastify.patch<{ Body: BookingPrefsBody }>(
    '/settings/booking',
    { schema: { body: bookingPrefsSchema }, preHandler: authenticatedTenant() },
    async (request, reply) => {
      const { slotStartTime, slotEndTime, ...corePrefs } = request.body;
      const existing = await repo.getForBusiness(request.businessId!);
      const existingBookingSettings = (existing?.bookingSettings ?? {}) as Record<string, unknown>;
      const bookingSettings = { ...existingBookingSettings };
      if (slotStartTime !== undefined) bookingSettings.slotStartTime = slotStartTime;
      if (slotEndTime !== undefined) bookingSettings.slotEndTime = slotEndTime;
      const s = await repo.upsert(request.businessId!, { ...corePrefs, bookingSettings } as never);
      reply.status(200).send(successResponse(toBookingPrefsResponse(s), request.requestId, 'Booking preferences saved'));
    },
  );

  // ── Notification Preferences ───────────────────────────────────────────
  fastify.get(
    '/settings/notifications',
    { preHandler: authenticatedTenant() },
    async (request, reply) => {
      const s = await repo.getForBusiness(request.businessId!);
      const prefs = s ? toNotifPrefsResponse(s) : DEFAULT_NOTIF_PREFS;
      reply.status(200).send(successResponse(prefs, request.requestId));
    },
  );

  fastify.patch<{ Body: NotificationPrefsBody }>(
    '/settings/notifications',
    { schema: { body: notificationPrefsSchema }, preHandler: authenticatedTenant() },
    async (request, reply) => {
      const { reminderHoursBefore, ...notifFlags } = request.body;
      const existing = await repo.getForBusiness(request.businessId!);
      const existingPrefs = (existing?.notificationPreferences ?? {}) as Record<string, unknown>;
      const merged = { ...existingPrefs, ...notifFlags };
      const update: Record<string, unknown> = { notificationPreferences: merged };
      if (reminderHoursBefore !== undefined) update.reminderHoursBefore = reminderHoursBefore;
      const s = await repo.upsert(request.businessId!, update as never);
      reply.status(200).send(successResponse(toNotifPrefsResponse(s), request.requestId, 'Notification preferences saved'));
    },
  );

  // ── Payment Settings ───────────────────────────────────────────────────
  fastify.get(
    '/settings/payment',
    { preHandler: authenticatedTenant() },
    async (request, reply) => {
      const [s, business] = await Promise.all([
        repo.getForBusiness(request.businessId!),
        businessesRepo.findById(request.businessId!),
      ]);
      if (!business) throw AppError.notFound('BUSINESS_NOT_FOUND', 'Business not found');
      const data = s
        ? toPaymentResponse(s, business)
        : { currency: business.currency, taxEnabled: false, taxPercentage: 0, acceptOnlinePayments: false, sendPaymentReceipts: true, paymentTerms: null, cancellationPolicy: null };
      reply.status(200).send(successResponse(data, request.requestId));
    },
  );

  fastify.patch<{ Body: PaymentSettingsBody }>(
    '/settings/payment',
    { schema: { body: paymentSettingsSchema }, preHandler: authenticatedTenant() },
    async (request, reply) => {
      const { currency, taxEnabled, taxPercentage, acceptOnlinePayments, sendPaymentReceipts, paymentTerms, cancellationPolicy } = request.body;
      const settingsUpdate: Record<string, unknown> = {};
      if (taxEnabled !== undefined) settingsUpdate.taxEnabled = taxEnabled;
      if (taxPercentage !== undefined) settingsUpdate.taxPercentage = taxPercentage;

      const existing = await repo.getForBusiness(request.businessId!);
      const existingPs = (existing?.paymentSettings ?? {}) as Record<string, unknown>;
      const paymentSettingsJson: Record<string, unknown> = { ...existingPs };
      if (acceptOnlinePayments !== undefined) paymentSettingsJson.acceptOnlinePayments = acceptOnlinePayments;
      if (sendPaymentReceipts !== undefined) paymentSettingsJson.sendPaymentReceipts = sendPaymentReceipts;
      if (paymentTerms !== undefined) paymentSettingsJson.paymentTerms = paymentTerms;
      if (cancellationPolicy !== undefined) paymentSettingsJson.cancellationPolicy = cancellationPolicy;
      settingsUpdate.paymentSettings = paymentSettingsJson;

      const [s, business] = await Promise.all([
        repo.upsert(request.businessId!, settingsUpdate as never),
        currency ? businessesRepo.update(request.businessId!, { currency }) : businessesRepo.findById(request.businessId!),
      ]);
      if (!business) throw AppError.notFound('BUSINESS_NOT_FOUND', 'Business not found');
      reply.status(200).send(successResponse(toPaymentResponse(s, business), request.requestId, 'Payment settings saved'));
    },
  );

  // ── Subscription (read-only) ───────────────────────────────────────────
  fastify.get(
    '/settings/subscription',
    { preHandler: authenticatedTenant() },
    async (request, reply) => {
      const sub = await repo.getSubscription(request.businessId!);
      reply.status(200).send(successResponse(sub, request.requestId));
    },
  );

  // ── Change Password ────────────────────────────────────────────────────
  fastify.post<{ Body: ChangePasswordBody }>(
    '/auth/change-password',
    { schema: { body: changePasswordSchema }, preHandler: authenticate },
    async (request, reply) => {
      if (!request.authUserId) throw AppError.unauthorized();
      const user = await usersRepo.findById(request.authUserId);
      if (!user) throw AppError.unauthorized();
      if (!user.passwordHash) {
        throw AppError.badRequest('NO_PASSWORD', 'Your account uses Google sign-in. Set a password via "Forgot password" first.');
      }
      const valid = await verifyPasswordTimingSafe(request.body.currentPassword, user.passwordHash);
      if (!valid) throw AppError.badRequest('WRONG_PASSWORD', 'Current password is incorrect');
      const newHash = await hashPassword(request.body.newPassword);
      await usersRepo.updatePasswordHash(request.authUserId, newHash);
      reply.status(200).send(successResponse({ changed: true }, request.requestId, 'Password changed successfully'));
    },
  );
};

export default settingsRoutes;
