import { db } from '../../db/client.js';
import { AppointmentsRepository } from './appointments.repository.js';
import { InvoicesRepository } from '../payments/invoices.repository.js';
import { ClientsRepository } from '../clients/clients.repository.js';
import { ServicesRepository } from '../services/services.repository.js';
import { PackagesRepository } from '../services/packages.repository.js';
import { StaffRepository } from '../settings/staff.repository.js';
import { BusinessesRepository } from '../settings/businesses.repository.js';
import { generateAppointmentNumber } from './appointment-number.js';
import { computeTotals, type PricedLineItem } from './pricing.js';
import { isValidStatusTransition } from './status-transitions.js';
import { resolveWeekdayInTimezone, isEffectiveOnDate } from './slot-math.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import { createModuleLogger } from '../../config/logger.js';
import { emitOutboxEvent } from '../_shared/outbox/outbox.service.js';
import { OUTBOX_EVENT_TYPES } from '../_shared/outbox/outbox-events.js';
import { scheduleReminderJob, cancelReminderJobs } from '../../queues/reminder.queue.js';
import { appointmentStaffAssignments, type Appointment } from '../../db/schema/appointments.js';
import type { AppointmentStatus } from '../../config/constants.js';
import type { CreateAppointmentBody, ListAppointmentsQuery } from './appointments.schema.js';
import { staffWorkingHours } from '../../db/schema/staff.js';
import { eq, and } from 'drizzle-orm';

const log = createModuleLogger('appointments');

const POSTGRES_EXCLUSION_VIOLATION = '23P01';

interface ResolvedItem {
  staffId: string;
  nameSnapshot: string;
  serviceId?: string;
  packageId?: string;
  durationMinutes: number;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
}

export class AppointmentsService {
  private readonly repo = new AppointmentsRepository(db);
  private readonly invoicesRepo = new InvoicesRepository(db);
  private readonly clientsRepo = new ClientsRepository(db);
  private readonly servicesRepo = new ServicesRepository(db);
  private readonly packagesRepo = new PackagesRepository(db);
  private readonly staffRepo = new StaffRepository(db);
  private readonly businessesRepo = new BusinessesRepository(db);

  async create(businessId: string, input: CreateAppointmentBody, createdBy?: string): Promise<Appointment> {
    const business = await this.businessesRepo.findById(businessId);
    if (!business) throw AppError.notFound(ERROR_CODES.BUSINESS_NOT_FOUND, 'Business not found');

    const client = await this.clientsRepo.findById(businessId, input.clientId);
    if (!client) throw AppError.notFound(ERROR_CODES.CLIENT_NOT_FOUND, 'Client not found');

    const startAt = new Date(input.startAt);
    if (Number.isNaN(startAt.getTime())) {
      throw AppError.badRequest(ERROR_CODES.VALIDATION_ERROR, 'startAt must be a valid ISO 8601 timestamp');
    }
    if (startAt.getTime() < Date.now() - 60_000) {
      throw AppError.badRequest(ERROR_CODES.VALIDATION_ERROR, 'startAt cannot be in the past');
    }

    const resolvedItems = await this.resolveAndValidateItems(businessId, input.items, startAt, business.timezone);

    const totals = computeTotals(
      resolvedItems.map<PricedLineItem>((item) => ({
        nameSnapshot: item.nameSnapshot,
        serviceId: item.serviceId,
        packageId: item.packageId,
        durationMinutes: item.durationMinutes,
        quantity: item.quantity,
        unitPriceMinor: item.unitPriceMinor,
        lineTotalMinor: item.lineTotalMinor,
      })),
      0,
    );

    const endAt = this.computeOverallEndAt(startAt, resolvedItems);

    let attempt = 0;
    const maxAttempts = 3;
    while (attempt < maxAttempts) {
      attempt += 1;
      try {
        return await this.insertAppointmentTransaction(
          businessId,
          business.timezone,
          business.currency,
          client.id,
          startAt,
          endAt,
          resolvedItems,
          totals,
          input,
          createdBy,
        );
      } catch (err) {
        if (this.isExclusionViolation(err)) {
          log.warn(
            { event: 'appointment.slot_conflict', businessId, attempt },
            'Concurrent booking conflict detected on staff assignment, slot unavailable',
          );
          throw AppError.conflict(
            ERROR_CODES.APPOINTMENT_SLOT_UNAVAILABLE,
            'The selected appointment slot is no longer available',
          );
        }
        if (this.isUniqueViolation(err) && attempt < maxAttempts) {
          continue; // appointment_number collision — retry with a freshly generated number
        }
        throw err;
      }
    }

    throw AppError.internal('APPOINTMENT_CREATE_FAILED', 'Failed to create appointment after retries');
  }

  private async insertAppointmentTransaction(
    businessId: string,
    timezone: string,
    currency: string,
    clientId: string,
    startAt: Date,
    endAt: Date,
    resolvedItems: ResolvedItem[],
    totals: ReturnType<typeof computeTotals>,
    input: CreateAppointmentBody,
    createdBy: string | undefined,
  ): Promise<Appointment> {
    return db.transaction(async (tx) => {
      const appointment = await this.repo.create(
        {
          businessId,
          appointmentNumber: generateAppointmentNumber(),
          clientId,
          startAt,
          endAt,
          businessTimezone: timezone,
          status: 'pending',
          source: input.source ?? 'dashboard',
          currency,
          subtotalMinor: totals.subtotalMinor,
          discountMinor: totals.discountMinor,
          taxMinor: totals.taxMinor,
          totalMinor: totals.totalMinor,
          location: input.location,
          customerNotes: input.customerNotes,
          internalNotes: input.internalNotes,
          createdBy,
        },
        tx,
      );

      const insertedItems = await this.repo.insertItems(
        resolvedItems.map((item) => ({
          businessId,
          appointmentId: appointment.id,
          serviceId: item.serviceId,
          packageId: item.packageId,
          nameSnapshot: item.nameSnapshot,
          durationMinutes: item.durationMinutes,
          quantity: item.quantity,
          unitPriceMinor: item.unitPriceMinor,
          lineTotalMinor: item.lineTotalMinor,
        })),
        tx,
      );

      let cursor = startAt.getTime();
      const assignmentRows = resolvedItems.map((item, index) => {
        const itemStart = new Date(cursor + item.bufferBeforeMinutes * 60_000);
        const itemEnd = new Date(itemStart.getTime() + item.durationMinutes * 60_000);
        cursor = itemEnd.getTime() + item.bufferAfterMinutes * 60_000;
        return {
          businessId,
          appointmentId: appointment.id,
          appointmentItemId: insertedItems[index]?.id,
          staffId: item.staffId,
          startAt: itemStart,
          endAt: itemEnd,
        };
      });

      // The database exclusion constraint on appointment_staff_assignments
      // (staff_id, tstzrange(start_at, end_at)) is the authoritative guard
      // against double-booking under concurrency; this insert is what the
      // constraint protects, and a violation here is caught by the caller.
      await this.repo.insertStaffAssignments(assignmentRows, tx);

      await this.repo.insertStatusHistory(
        {
          businessId,
          appointmentId: appointment.id,
          oldStatus: null,
          newStatus: 'pending',
          actorUserId: createdBy,
          reason: 'Appointment created',
        },
        tx,
      );

      await emitOutboxEvent(
        businessId,
        OUTBOX_EVENT_TYPES.APPOINTMENT_CREATED,
        {
          appointmentId: appointment.id,
          clientId: appointment.clientId,
          staffIds: resolvedItems.map((item) => item.staffId),
          startAt: appointment.startAt.toISOString(),
        },
        tx,
      );

      return appointment;
    });
  }

  private async resolveAndValidateItems(
    businessId: string,
    items: CreateAppointmentBody['items'],
    startAt: Date,
    timezone: string,
  ): Promise<ResolvedItem[]> {
    const resolved: ResolvedItem[] = [];

    // When no staffId is provided, auto-assign the first active bookable staff member.
    const autoStaff = async (): Promise<string> => {
      const bookable = await this.staffRepo.listBookable(businessId);
      const first = bookable[0];
      if (!first) throw AppError.badRequest(ERROR_CODES.STAFF_UNAVAILABLE, 'No bookable staff member available');
      return first.id;
    };

    for (const item of items) {
      const staffId = item.staffId ?? (await autoStaff());

      const staffMember = await this.staffRepo.findById(businessId, staffId);
      if (!staffMember || staffMember.status !== 'active' || !staffMember.isBookable) {
        throw AppError.badRequest(ERROR_CODES.STAFF_UNAVAILABLE, 'Selected staff member is not bookable');
      }

      if (item.serviceId) {
        const service = await this.servicesRepo.findById(businessId, item.serviceId);
        if (!service || !service.isActive) {
          throw AppError.notFound(ERROR_CODES.SERVICE_NOT_FOUND, 'Service not found or inactive');
        }

        const assignedStaffIds = await this.servicesRepo.getAssignedStaffIds(businessId, service.id);
        if (assignedStaffIds.length > 0 && !assignedStaffIds.includes(staffId)) {
          throw AppError.badRequest(
            ERROR_CODES.STAFF_CANNOT_PERFORM_SERVICE,
            'Selected staff member cannot perform this service',
          );
        }

        const unitPriceMinor = service.salePriceMinor ?? service.priceMinor;
        resolved.push({
          staffId,
          nameSnapshot: service.name,
          serviceId: service.id,
          durationMinutes: service.durationMinutes,
          quantity: item.quantity,
          unitPriceMinor,
          lineTotalMinor: unitPriceMinor * item.quantity,
          bufferBeforeMinutes: service.bufferBeforeMinutes,
          bufferAfterMinutes: service.bufferAfterMinutes,
        });
      } else if (item.packageId) {
        const pkg = await this.packagesRepo.findById(businessId, item.packageId);
        if (!pkg || !pkg.isActive) {
          throw AppError.notFound('PACKAGE_NOT_FOUND', 'Package not found or inactive');
        }
        const packageItemRows = await this.packagesRepo.getItems(pkg.id);
        const totalDuration = await this.sumPackageDuration(businessId, packageItemRows);
        const unitPriceMinor = pkg.salePriceMinor ?? pkg.priceMinor;

        resolved.push({
          staffId,
          nameSnapshot: pkg.name,
          packageId: pkg.id,
          durationMinutes: totalDuration,
          quantity: item.quantity,
          unitPriceMinor,
          lineTotalMinor: unitPriceMinor * item.quantity,
          bufferBeforeMinutes: 0,
          bufferAfterMinutes: 0,
        });
      }
    }

    // Re-verify availability at submission time even though the client may
    // have previously fetched a slot list — the authoritative check happens
    // here (business hours / time off) and at the database (overlap).
    for (const item of resolved) {
      await this.assertWithinWorkingHours(item.staffId, startAt, item.durationMinutes, timezone);
    }

    return resolved;
  }

  private async sumPackageDuration(
    businessId: string,
    packageItemRows: Array<{ serviceId: string; quantity: number }>,
  ): Promise<number> {
    let total = 0;
    for (const row of packageItemRows) {
      const service = await this.servicesRepo.findById(businessId, row.serviceId);
      if (service) total += service.durationMinutes * row.quantity;
    }
    return total;
  }

  private async assertWithinWorkingHours(
    staffId: string,
    startAt: Date,
    durationMinutes: number,
    timezone: string,
  ): Promise<void> {
    const dateOnly = this.formatDateInTimezone(startAt, timezone);
    const weekday = resolveWeekdayInTimezone(dateOnly, timezone);

    // If staff has no working hours configured at all, skip the schedule check.
    const [anyHours] = await db
      .select({ id: staffWorkingHours.id })
      .from(staffWorkingHours)
      .where(eq(staffWorkingHours.staffId, staffId))
      .limit(1);
    if (!anyHours) return;

    const windows = await db
      .select()
      .from(staffWorkingHours)
      .where(and(eq(staffWorkingHours.staffId, staffId), eq(staffWorkingHours.weekday, weekday)));

    const applicable = windows.filter((w) => isEffectiveOnDate(w, dateOnly));
    if (applicable.length === 0) {
      throw AppError.badRequest(ERROR_CODES.OUTSIDE_BUSINESS_HOURS, 'Staff member is not working on this day');
    }

    const endAt = new Date(startAt.getTime() + durationMinutes * 60_000);
    const startLocal = this.formatTimeInTimezone(startAt, timezone);
    const endLocal = this.formatTimeInTimezone(endAt, timezone);

    const fitsWithinAWindow = applicable.some(
      (w) => startLocal >= w.startLocalTime && endLocal <= w.endLocalTime,
    );
    if (!fitsWithinAWindow) {
      throw AppError.badRequest(
        ERROR_CODES.OUTSIDE_BUSINESS_HOURS,
        'The selected time is outside staff working hours',
      );
    }

    const overlappingTimeOff = await this.staffRepo.findOverlappingTimeOff(staffId, startAt, endAt);
    if (overlappingTimeOff.length > 0) {
      throw AppError.conflict(
        ERROR_CODES.APPOINTMENT_SLOT_UNAVAILABLE,
        'Staff member is on approved time off during this period',
      );
    }
  }

  private computeOverallEndAt(startAt: Date, items: ResolvedItem[]): Date {
    let cursor = startAt.getTime();
    for (const item of items) {
      cursor += item.bufferBeforeMinutes * 60_000 + item.durationMinutes * 60_000 + item.bufferAfterMinutes * 60_000;
    }
    return new Date(cursor);
  }

  private formatDateInTimezone(date: Date, timezone: string): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    return `${year}-${month}-${day}`;
  }

  private formatTimeInTimezone(date: Date, timezone: string): string {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
    const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
    const second = parts.find((p) => p.type === 'second')?.value ?? '00';
    return `${hour}:${minute}:${second}`;
  }

  /**
   * Drizzle wraps the underlying `pg` driver error in a DrizzleQueryError,
   * so the Postgres SQLSTATE code lives on `err.cause.code`, not `err.code`
   * directly. This checks both locations defensively.
   */
  private getPostgresErrorCode(err: unknown): string | undefined {
    if (typeof err !== 'object' || err === null) return undefined;
    const direct = (err as { code?: string }).code;
    if (direct) return direct;
    const cause = (err as { cause?: { code?: string } }).cause;
    return cause?.code;
  }

  private isExclusionViolation(err: unknown): boolean {
    return this.getPostgresErrorCode(err) === POSTGRES_EXCLUSION_VIOLATION;
  }

  private isUniqueViolation(err: unknown): boolean {
    return this.getPostgresErrorCode(err) === '23505';
  }

  async get(businessId: string, id: string): Promise<Appointment> {
    const appointment = await this.repo.findById(businessId, id);
    if (!appointment) throw AppError.notFound(ERROR_CODES.APPOINTMENT_NOT_FOUND, 'Appointment not found');
    return appointment;
  }

  async getFullDetails(businessId: string, id: string) {
    const appointment = await this.get(businessId, id);
    const [items, staffAssignments, history, invoice] = await Promise.all([
      this.repo.getItems(id),
      this.repo.getStaffAssignments(id),
      this.repo.getStatusHistory(id),
      this.invoicesRepo.findByAppointmentId(businessId, id),
    ]);
    return { appointment, items, staffAssignments, history, invoice: invoice ?? null };
  }

  async list(businessId: string, query: ListAppointmentsQuery) {
    const offset = (query.page - 1) * query.limit;
    const { rows, total } = await this.repo.list(businessId, {
      status: query.status,
      staffId: query.staffId,
      serviceId: query.serviceId,
      clientId: query.clientId,
      paymentStatus: query.paymentStatus,
      dateFrom: query.dateFrom ? new Date(query.dateFrom) : undefined,
      dateTo: query.dateTo ? new Date(query.dateTo) : undefined,
      keyword: query.keyword,
      offset,
      limit: query.limit,
    });

    const clientIds = [...new Set(rows.map((row) => row.clientId))];
    const [clients, items] = await Promise.all([
      this.clientsRepo.findByIds(businessId, clientIds),
      this.repo.getItemsForAppointments(rows.map((row) => row.id)),
    ]);

    const clientNameById = new Map(clients.map((client) => [client.id, client.fullName]));
    const firstItemNameByAppointmentId = new Map<string, string>();
    for (const item of items) {
      if (!firstItemNameByAppointmentId.has(item.appointmentId)) {
        firstItemNameByAppointmentId.set(item.appointmentId, item.nameSnapshot);
      }
    }

    const rowsWithNames = rows.map((row) => ({
      ...row,
      clientName: clientNameById.get(row.clientId) ?? 'Unknown client',
      primaryServiceName: firstItemNameByAppointmentId.get(row.id) ?? null,
    }));

    return { rows: rowsWithNames, total, page: query.page, limit: query.limit };
  }

  async update(businessId: string, id: string, data: { customerNotes?: string; internalNotes?: string }) {
    const updated = await this.repo.update(businessId, id, data);
    if (!updated) throw AppError.notFound(ERROR_CODES.APPOINTMENT_NOT_FOUND, 'Appointment not found');
    return updated;
  }

  async transitionStatus(
    businessId: string,
    id: string,
    newStatus: AppointmentStatus,
    actorUserId: string | undefined,
    reason?: string,
  ): Promise<Appointment> {
    const updated = await db.transaction(async (tx) => {
      const current = await this.repo.findByIdForUpdate(businessId, id, tx);
      if (!current) throw AppError.notFound(ERROR_CODES.APPOINTMENT_NOT_FOUND, 'Appointment not found');

      if (!isValidStatusTransition(current.status as AppointmentStatus, newStatus)) {
        throw AppError.conflict(
          ERROR_CODES.CONFLICT,
          `Cannot transition appointment from ${current.status} to ${newStatus}`,
        );
      }

      const extra: Partial<Appointment> = {};
      if (newStatus === 'cancelled') {
        extra.cancelledAt = new Date();
        extra.cancellationReason = reason;
        await this.repo.cancelStaffAssignments(id, tx);
      }
      if (newStatus === 'completed') {
        extra.completedAt = new Date();
      }

      const updated = await this.repo.updateStatus(businessId, id, newStatus, extra, tx);
      if (!updated) throw AppError.notFound(ERROR_CODES.APPOINTMENT_NOT_FOUND, 'Appointment not found');

      await this.repo.insertStatusHistory(
        {
          businessId,
          appointmentId: id,
          oldStatus: current.status,
          newStatus,
          actorUserId,
          reason,
        },
        tx,
      );

      const outboxEventType =
        newStatus === 'confirmed'
          ? OUTBOX_EVENT_TYPES.APPOINTMENT_CONFIRMED
          : newStatus === 'cancelled'
            ? OUTBOX_EVENT_TYPES.APPOINTMENT_CANCELLED
            : newStatus === 'completed'
              ? OUTBOX_EVENT_TYPES.APPOINTMENT_COMPLETED
              : undefined;

      if (outboxEventType) {
        const staffAssignments = await this.repo.getStaffAssignments(id);
        await emitOutboxEvent(
          businessId,
          outboxEventType,
          {
            appointmentId: id,
            clientId: updated.clientId,
            staffIds: staffAssignments.map((a) => a.staffId),
            startAt: updated.startAt.toISOString(),
            reason,
          },
          tx,
        );
      }

      return updated;
    });

    if (newStatus === 'confirmed') {
      await scheduleReminderJob(
        { businessId, appointmentId: id, reminderType: '24h' },
        new Date(updated.startAt.getTime() - 24 * 60 * 60 * 1000),
      );
      await scheduleReminderJob(
        { businessId, appointmentId: id, reminderType: '2h' },
        new Date(updated.startAt.getTime() - 2 * 60 * 60 * 1000),
      );
    } else if (newStatus === 'cancelled' || newStatus === 'no_show') {
      await cancelReminderJobs(id);
    }

    return updated;
  }

  async reschedule(
    businessId: string,
    id: string,
    newStartAt: Date,
    actorUserId: string | undefined,
    reason?: string,
  ): Promise<Appointment> {
    const updated = await db.transaction(async (tx) => {
      const current = await this.repo.findByIdForUpdate(businessId, id, tx);
      if (!current) throw AppError.notFound(ERROR_CODES.APPOINTMENT_NOT_FOUND, 'Appointment not found');

      if (!['pending', 'confirmed'].includes(current.status)) {
        throw AppError.conflict(ERROR_CODES.CONFLICT, 'Only pending or confirmed appointments can be rescheduled');
      }

      const existingAssignments = await this.repo.getStaffAssignments(id);
      const durationMs = current.endAt.getTime() - current.startAt.getTime();
      const newEndAt = new Date(newStartAt.getTime() + durationMs);

      await this.assertRescheduleAvailability(existingAssignments, current, newStartAt);

      await tx
        .update(appointmentStaffAssignments)
        .set({ cancelledAt: new Date() })
        .where(eq(appointmentStaffAssignments.appointmentId, id));

      const offsetMs = newStartAt.getTime() - current.startAt.getTime();
      const newAssignmentRows = existingAssignments.map((a) => ({
        businessId,
        appointmentId: id,
        appointmentItemId: a.appointmentItemId,
        staffId: a.staffId,
        startAt: new Date(a.startAt.getTime() + offsetMs),
        endAt: new Date(a.endAt.getTime() + offsetMs),
      }));
      await this.repo.insertStaffAssignments(newAssignmentRows, tx);

      const updated = await this.repo.update(
        businessId,
        id,
        { startAt: newStartAt, endAt: newEndAt, status: 'pending' },
        tx,
      );
      if (!updated) throw AppError.notFound(ERROR_CODES.APPOINTMENT_NOT_FOUND, 'Appointment not found');

      await this.repo.insertStatusHistory(
        {
          businessId,
          appointmentId: id,
          oldStatus: current.status,
          newStatus: 'pending',
          actorUserId,
          reason: reason ?? 'Rescheduled',
        },
        tx,
      );

      await emitOutboxEvent(
        businessId,
        OUTBOX_EVENT_TYPES.APPOINTMENT_RESCHEDULED,
        {
          appointmentId: id,
          clientId: updated.clientId,
          staffIds: newAssignmentRows.map((a) => a.staffId),
          startAt: updated.startAt.toISOString(),
          reason,
        },
        tx,
      );

      return updated;
    });

    // The appointment reverts to "pending" on reschedule, so any reminders
    // scheduled for its old confirmed time must be cancelled; new reminders
    // are scheduled again once the appointment is re-confirmed.
    await cancelReminderJobs(id);

    return updated;
  }

  private async assertRescheduleAvailability(
    existingAssignments: Array<{ staffId: string; startAt: Date; endAt: Date }>,
    current: Appointment,
    newStartAt: Date,
  ): Promise<void> {
    const offsetMs = newStartAt.getTime() - current.startAt.getTime();
    for (const assignment of existingAssignments) {
      const durationMinutes = (assignment.endAt.getTime() - assignment.startAt.getTime()) / 60_000;
      const newAssignmentStart = new Date(assignment.startAt.getTime() + offsetMs);
      await this.assertWithinWorkingHours(
        assignment.staffId,
        newAssignmentStart,
        durationMinutes,
        current.businessTimezone,
      );
    }
  }
}
