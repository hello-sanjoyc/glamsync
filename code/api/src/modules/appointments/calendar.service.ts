import { and, eq, gte, isNull, lte, ne } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { appointments, appointmentStaffAssignments } from '../../db/schema/appointments.js';
import { blockedSlots } from '../../db/schema/availability.js';
import { BusinessesRepository } from '../settings/businesses.repository.js';
import { zonedDateTimeToUtc } from '../../common/dates/timezone.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';

const businessesRepo = new BusinessesRepository(db);

export interface CalendarEvent {
  appointmentId: string;
  appointmentNumber: string;
  status: string;
  startAt: string;
  endAt: string;
  staffId: string;
}

export class CalendarService {
  async getRange(businessId: string, rangeStartDate: string, rangeEndDate: string, staffId?: string) {
    const business = await businessesRepo.findById(businessId);
    if (!business) throw AppError.notFound(ERROR_CODES.BUSINESS_NOT_FOUND, 'Business not found');

    const rangeStart = zonedDateTimeToUtc(rangeStartDate, '00:00', business.timezone);
    const rangeEnd = zonedDateTimeToUtc(rangeEndDate, '23:59', business.timezone);

    const conditions = [
      eq(appointmentStaffAssignments.businessId, businessId),
      isNull(appointmentStaffAssignments.cancelledAt),
      gte(appointmentStaffAssignments.startAt, rangeStart),
      lte(appointmentStaffAssignments.endAt, rangeEnd),
      ne(appointments.status, 'cancelled'),
    ];
    if (staffId) conditions.push(eq(appointmentStaffAssignments.staffId, staffId));

    const rows = await db
      .select({
        appointmentId: appointments.id,
        appointmentNumber: appointments.appointmentNumber,
        status: appointments.status,
        startAt: appointmentStaffAssignments.startAt,
        endAt: appointmentStaffAssignments.endAt,
        staffId: appointmentStaffAssignments.staffId,
      })
      .from(appointmentStaffAssignments)
      .innerJoin(appointments, eq(appointments.id, appointmentStaffAssignments.appointmentId))
      .where(and(...conditions));

    const blockedRows = await db
      .select()
      .from(blockedSlots)
      .where(
        and(
          eq(blockedSlots.businessId, businessId),
          gte(blockedSlots.startsAt, rangeStart),
          lte(blockedSlots.endsAt, rangeEnd),
          ...(staffId ? [eq(blockedSlots.staffId, staffId)] : []),
        ),
      );

    return {
      timezone: business.timezone,
      events: rows.map((r) => ({
        appointmentId: r.appointmentId,
        appointmentNumber: r.appointmentNumber,
        status: r.status,
        startAt: r.startAt.toISOString(),
        endAt: r.endAt.toISOString(),
        staffId: r.staffId,
      })),
      blockedSlots: blockedRows.map((b) => ({
        id: b.id,
        staffId: b.staffId,
        startAt: b.startsAt.toISOString(),
        endAt: b.endsAt.toISOString(),
        reason: b.reason,
      })),
    };
  }

  async createBlockedSlot(
    businessId: string,
    input: { staffId?: string; startsAt: Date; endsAt: Date; reason?: string },
    createdBy?: string,
  ) {
    if (input.endsAt <= input.startsAt) {
      throw AppError.badRequest(ERROR_CODES.VALIDATION_ERROR, 'endsAt must be after startsAt');
    }
    const [row] = await db
      .insert(blockedSlots)
      .values({
        businessId,
        staffId: input.staffId,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        reason: input.reason,
        createdBy,
      })
      .returning();
    if (!row) throw new Error('Failed to create blocked slot');
    return row;
  }

  async removeBlockedSlot(businessId: string, id: string): Promise<void> {
    await db
      .delete(blockedSlots)
      .where(and(eq(blockedSlots.businessId, businessId), eq(blockedSlots.id, id)));
  }

  async listBlockedSlots(businessId: string) {
    return db.select().from(blockedSlots).where(eq(blockedSlots.businessId, businessId));
  }
}
