import { db } from '../../../db/client.js';
import { BusinessesRepository } from '../../settings/businesses.repository.js';
import { ClientsRepository } from '../../clients/clients.repository.js';
import { ServicesRepository } from '../../services/services.repository.js';
import { PackagesRepository } from '../../services/packages.repository.js';
import { AppointmentsService } from '../../appointments/appointments.service.js';
import { AvailabilityService } from '../../appointments/availability.service.js';
import { resolveDuration } from '../../appointments/duration-resolver.js';
import { PublicBookingTokensRepository } from './public-booking-tokens.repository.js';
import { generateBookingReference, generateManagementToken } from './booking-token.js';
import { normalizePhone } from '../../../common/utils/phone.js';
import { hashToken } from '../../../common/security/tokens.js';
import { AppError } from '../../../common/errors/app-error.js';
import { ERROR_CODES } from '../../../common/errors/error-codes.js';
import { createModuleLogger } from '../../../config/logger.js';
import type { PublicCreateAppointmentBody } from './public-booking.schema.js';

const log = createModuleLogger('public-booking');
const BOOKING_TOKEN_TTL_MS = 180 * 24 * 60 * 60 * 1000; // 6 months — enough to manage a booking well after the fact

export class PublicBookingService {
  private readonly businessesRepo = new BusinessesRepository(db);
  private readonly clientsRepo = new ClientsRepository(db);
  private readonly servicesRepo = new ServicesRepository(db);
  private readonly packagesRepo = new PackagesRepository(db);
  private readonly appointmentsService = new AppointmentsService();
  private readonly availabilityService = new AvailabilityService();
  private readonly tokensRepo = new PublicBookingTokensRepository(db);

  async getBusinessBySlug(slug: string) {
    const business = await this.businessesRepo.findBySlug(slug);
    if (!business || business.status !== 'active') {
      throw AppError.notFound(ERROR_CODES.BUSINESS_NOT_FOUND, 'Business not found');
    }
    return business;
  }

  async listPublicServices(businessId: string) {
    const { rows } = await this.servicesRepo.list(businessId, { isActive: true, offset: 0, limit: 100 });
    return rows.filter((s) => s.onlineBookable);
  }

  async listPublicPackages(businessId: string) {
    const { rows } = await this.packagesRepo.list(businessId, { isActive: true, offset: 0, limit: 100 });
    return rows;
  }

  async getPublicAvailability(
    businessId: string,
    staffId: string,
    date: string,
    options: { serviceId?: string; packageId?: string },
  ) {
    const business = await this.businessesRepo.findById(businessId);
    if (!business) throw AppError.notFound(ERROR_CODES.BUSINESS_NOT_FOUND, 'Business not found');

    const { durationMinutes, bufferBeforeMinutes, bufferAfterMinutes } = await resolveDuration(businessId, options);

    const slots = await this.availabilityService.getAvailableSlots({
      businessId,
      staffId,
      date,
      durationMinutes,
      bufferBeforeMinutes,
      bufferAfterMinutes,
      timezone: business.timezone,
    });

    return { timezone: business.timezone, slots };
  }

  async createBooking(businessSlug: string, input: PublicCreateAppointmentBody) {
    const business = await this.getBusinessBySlug(businessSlug);

    const normalizedPhone = normalizePhone(input.client.phone);
    let client = await this.clientsRepo.findByPhone(business.id, normalizedPhone);
    if (!client) {
      client = await this.clientsRepo.create({
        businessId: business.id,
        fullName: input.client.fullName,
        email: input.client.email,
        normalizedPhone,
        marketingConsentStatus: 'unknown',
        tags: [],
      });
    }

    const appointment = await this.appointmentsService.create(business.id, {
      clientId: client.id,
      startAt: input.startAt,
      source: 'public',
      customerNotes: input.customerNotes,
      items: [
        {
          serviceId: input.serviceId,
          packageId: input.packageId,
          staffId: input.staffId,
          quantity: 1,
        },
      ],
    });

    const reference = generateBookingReference();
    const { rawToken, tokenHash } = generateManagementToken();
    await this.tokensRepo.create({
      businessId: business.id,
      appointmentId: appointment.id,
      reference,
      tokenHash,
      expiresAt: new Date(Date.now() + BOOKING_TOKEN_TTL_MS),
    });

    log.info({ event: 'public_booking.created', businessId: business.id, appointmentId: appointment.id }, 'Public booking created');

    return { appointment, reference, managementToken: rawToken };
  }

  async getBookingByReference(reference: string) {
    const tokenRecord = await this.tokensRepo.findByReference(reference);
    if (!tokenRecord) throw AppError.notFound(ERROR_CODES.NOT_FOUND, 'Booking not found');

    const appointment = await this.appointmentsService.get(tokenRecord.businessId, tokenRecord.appointmentId);
    return appointment;
  }

  async cancelBooking(reference: string, rawToken: string, reason?: string) {
    const tokenHash = hashToken(rawToken);
    const tokenRecord = await this.tokensRepo.findValidByReferenceAndHash(reference, tokenHash);
    if (!tokenRecord) {
      throw AppError.unauthorized(ERROR_CODES.INVALID_BOOKING_TOKEN, 'Invalid or expired booking management token');
    }

    return this.appointmentsService.transitionStatus(
      tokenRecord.businessId,
      tokenRecord.appointmentId,
      'cancelled',
      undefined,
      reason ?? 'Cancelled by customer',
    );
  }

  async rescheduleBooking(reference: string, rawToken: string, newStartAt: Date) {
    const tokenHash = hashToken(rawToken);
    const tokenRecord = await this.tokensRepo.findValidByReferenceAndHash(reference, tokenHash);
    if (!tokenRecord) {
      throw AppError.unauthorized(ERROR_CODES.INVALID_BOOKING_TOKEN, 'Invalid or expired booking management token');
    }

    return this.appointmentsService.reschedule(
      tokenRecord.businessId,
      tokenRecord.appointmentId,
      newStartAt,
      undefined,
      'Rescheduled by customer',
    );
  }
}
