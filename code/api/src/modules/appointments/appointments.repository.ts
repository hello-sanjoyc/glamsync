import { and, desc, eq, exists, gte, ilike, inArray, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database, Executor } from '../../db/client.js';
import {
  appointments,
  appointmentItems,
  appointmentStaffAssignments,
  appointmentStatusHistory,
  type Appointment,
  type NewAppointment,
  type AppointmentItem,
  type AppointmentStaffAssignment,
} from '../../db/schema/appointments.js';
import { clients } from '../../db/schema/clients.js';
import type { AppointmentStatus } from '../../config/constants.js';

export interface AppointmentListFilters {
  status?: AppointmentStatus;
  staffId?: string;
  serviceId?: string;
  clientId?: string;
  paymentStatus?: string;
  dateFrom?: Date;
  dateTo?: Date;
  keyword?: string;
  offset: number;
  limit: number;
}

export class AppointmentsRepository {
  constructor(private readonly db: Database) {}

  async create(data: NewAppointment, executor: Executor = this.db): Promise<Appointment> {
    const [row] = await executor.insert(appointments).values(data).returning();
    if (!row) throw new Error('Failed to create appointment');
    return row;
  }

  async findById(businessId: string, id: string): Promise<Appointment | undefined> {
    const [row] = await this.db
      .select()
      .from(appointments)
      .where(and(eq(appointments.businessId, businessId), eq(appointments.id, id)))
      .limit(1);
    return row;
  }

  async findByIdForUpdate(
    businessId: string,
    id: string,
    executor: Executor,
  ): Promise<Appointment | undefined> {
    const [row] = await executor
      .select()
      .from(appointments)
      .where(and(eq(appointments.businessId, businessId), eq(appointments.id, id)))
      .for('update')
      .limit(1);
    return row;
  }

  async list(
    businessId: string,
    filters: AppointmentListFilters,
  ): Promise<{ rows: Appointment[]; total: number }> {
    const conditions: SQL[] = [eq(appointments.businessId, businessId)];

    if (filters.status) conditions.push(eq(appointments.status, filters.status));
    if (filters.clientId) conditions.push(eq(appointments.clientId, filters.clientId));
    if (filters.paymentStatus) conditions.push(eq(appointments.paymentStatus, filters.paymentStatus));
    if (filters.dateFrom) conditions.push(gte(appointments.startAt, filters.dateFrom));
    if (filters.dateTo) conditions.push(lte(appointments.startAt, filters.dateTo));

    if (filters.staffId) {
      conditions.push(
        exists(
          this.db
            .select({ one: sql`1` })
            .from(appointmentStaffAssignments)
            .where(
              and(
                eq(appointmentStaffAssignments.appointmentId, appointments.id),
                eq(appointmentStaffAssignments.staffId, filters.staffId),
              ),
            ),
        ),
      );
    }

    if (filters.serviceId) {
      conditions.push(
        exists(
          this.db
            .select({ one: sql`1` })
            .from(appointmentItems)
            .where(
              and(
                eq(appointmentItems.appointmentId, appointments.id),
                eq(appointmentItems.serviceId, filters.serviceId),
              ),
            ),
        ),
      );
    }

    if (filters.keyword) {
      const term = `%${filters.keyword}%`;
      conditions.push(
        exists(
          this.db
            .select({ one: sql`1` })
            .from(clients)
            .where(
              and(
                eq(clients.id, appointments.clientId),
                or(
                  ilike(clients.fullName, term),
                  ilike(clients.email, term),
                  ilike(clients.normalizedPhone, term),
                ),
              ),
            ),
        ),
      );
    }

    const where = and(...conditions);

    const [rows, countResult] = await Promise.all([
      this.db
        .select()
        .from(appointments)
        .where(where)
        .orderBy(desc(appointments.startAt))
        .limit(filters.limit)
        .offset(filters.offset),
      this.db.select({ count: sql<number>`count(*)::int` }).from(appointments).where(where),
    ]);

    return { rows, total: countResult[0]?.count ?? 0 };
  }

  async updateStatus(
    businessId: string,
    id: string,
    status: AppointmentStatus,
    extra: Partial<NewAppointment> = {},
    executor: Executor = this.db,
  ): Promise<Appointment | undefined> {
    const [row] = await executor
      .update(appointments)
      .set({ status, ...extra, updatedAt: new Date() })
      .where(and(eq(appointments.businessId, businessId), eq(appointments.id, id)))
      .returning();
    return row;
  }

  async update(
    businessId: string,
    id: string,
    data: Partial<NewAppointment>,
    executor: Executor = this.db,
  ): Promise<Appointment | undefined> {
    const [row] = await executor
      .update(appointments)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(appointments.businessId, businessId), eq(appointments.id, id)))
      .returning();
    return row;
  }

  async insertItems(items: Array<typeof appointmentItems.$inferInsert>, executor: Executor): Promise<AppointmentItem[]> {
    if (items.length === 0) return [];
    return executor.insert(appointmentItems).values(items).returning();
  }

  async insertStaffAssignments(
    assignments: Array<typeof appointmentStaffAssignments.$inferInsert>,
    executor: Executor,
  ): Promise<AppointmentStaffAssignment[]> {
    if (assignments.length === 0) return [];
    return executor.insert(appointmentStaffAssignments).values(assignments).returning();
  }

  async cancelStaffAssignments(appointmentId: string, executor: Executor): Promise<void> {
    await executor
      .update(appointmentStaffAssignments)
      .set({ cancelledAt: new Date() })
      .where(eq(appointmentStaffAssignments.appointmentId, appointmentId));
  }

  async insertStatusHistory(
    entry: typeof appointmentStatusHistory.$inferInsert,
    executor: Executor,
  ): Promise<void> {
    await executor.insert(appointmentStatusHistory).values(entry);
  }

  async getStatusHistory(appointmentId: string) {
    return this.db
      .select()
      .from(appointmentStatusHistory)
      .where(eq(appointmentStatusHistory.appointmentId, appointmentId))
      .orderBy(desc(appointmentStatusHistory.createdAt));
  }

  async getItems(appointmentId: string): Promise<AppointmentItem[]> {
    return this.db.select().from(appointmentItems).where(eq(appointmentItems.appointmentId, appointmentId));
  }

  async getItemsForAppointments(appointmentIds: string[]): Promise<AppointmentItem[]> {
    if (appointmentIds.length === 0) return [];
    return this.db.select().from(appointmentItems).where(inArray(appointmentItems.appointmentId, appointmentIds));
  }

  async getStaffAssignments(appointmentId: string): Promise<AppointmentStaffAssignment[]> {
    return this.db
      .select()
      .from(appointmentStaffAssignments)
      .where(eq(appointmentStaffAssignments.appointmentId, appointmentId));
  }
}
