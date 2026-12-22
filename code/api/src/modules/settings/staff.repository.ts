import { and, eq, gte, lte } from 'drizzle-orm';
import type { Database, Executor } from '../../db/client.js';
import {
  staff,
  staffWorkingHours,
  staffBreaks,
  staffTimeOff,
  type Staff,
  type NewStaff,
  type StaffWorkingHours,
  type StaffBreak,
  type StaffTimeOff,
} from '../../db/schema/staff.js';

export class StaffRepository {
  constructor(private readonly db: Database) {}

  async create(data: NewStaff, executor: Executor = this.db): Promise<Staff> {
    const [row] = await executor.insert(staff).values(data).returning();
    if (!row) throw new Error('Failed to create staff');
    return row;
  }

  async findById(businessId: string, id: string): Promise<Staff | undefined> {
    const [row] = await this.db
      .select()
      .from(staff)
      .where(and(eq(staff.businessId, businessId), eq(staff.id, id)))
      .limit(1);
    return row;
  }

  async list(businessId: string): Promise<Staff[]> {
    return this.db.select().from(staff).where(eq(staff.businessId, businessId));
  }

  async listBookable(businessId: string): Promise<Staff[]> {
    return this.db
      .select()
      .from(staff)
      .where(and(eq(staff.businessId, businessId), eq(staff.isBookable, true), eq(staff.status, 'active')));
  }

  async update(businessId: string, id: string, data: Partial<NewStaff>): Promise<Staff | undefined> {
    const [row] = await this.db
      .update(staff)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(staff.businessId, businessId), eq(staff.id, id)))
      .returning();
    return row;
  }

  async remove(businessId: string, id: string): Promise<void> {
    await this.db.update(staff).set({ status: 'inactive', updatedAt: new Date() }).where(
      and(eq(staff.businessId, businessId), eq(staff.id, id)),
    );
  }

  async getWorkingHours(staffId: string): Promise<StaffWorkingHours[]> {
    return this.db.select().from(staffWorkingHours).where(eq(staffWorkingHours.staffId, staffId));
  }

  async setWorkingHours(
    businessId: string,
    staffId: string,
    rows: Array<Omit<StaffWorkingHours, 'id' | 'businessId' | 'staffId'>>,
  ): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.delete(staffWorkingHours).where(eq(staffWorkingHours.staffId, staffId));
      if (rows.length > 0) {
        await tx.insert(staffWorkingHours).values(
          rows.map((r) => ({ ...r, businessId, staffId })),
        );
      }
    });
  }

  async getBreaks(staffId: string): Promise<StaffBreak[]> {
    return this.db.select().from(staffBreaks).where(eq(staffBreaks.staffId, staffId));
  }

  async setBreaks(
    businessId: string,
    staffId: string,
    rows: Array<Omit<StaffBreak, 'id' | 'businessId' | 'staffId'>>,
  ): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.delete(staffBreaks).where(eq(staffBreaks.staffId, staffId));
      if (rows.length > 0) {
        await tx.insert(staffBreaks).values(rows.map((r) => ({ ...r, businessId, staffId })));
      }
    });
  }

  async createTimeOff(data: {
    businessId: string;
    staffId: string;
    startsAt: Date;
    endsAt: Date;
    reason?: string;
  }): Promise<StaffTimeOff> {
    const [row] = await this.db.insert(staffTimeOff).values(data).returning();
    if (!row) throw new Error('Failed to create time off');
    return row;
  }

  async listTimeOff(staffId: string): Promise<StaffTimeOff[]> {
    return this.db
      .select()
      .from(staffTimeOff)
      .where(and(eq(staffTimeOff.staffId, staffId), eq(staffTimeOff.status, 'approved')));
  }

  async findOverlappingTimeOff(staffId: string, start: Date, end: Date): Promise<StaffTimeOff[]> {
    return this.db
      .select()
      .from(staffTimeOff)
      .where(
        and(
          eq(staffTimeOff.staffId, staffId),
          eq(staffTimeOff.status, 'approved'),
          lte(staffTimeOff.startsAt, end),
          gte(staffTimeOff.endsAt, start),
        ),
      );
  }

  async removeTimeOff(businessId: string, staffId: string, timeOffId: string): Promise<void> {
    await this.db
      .delete(staffTimeOff)
      .where(
        and(
          eq(staffTimeOff.businessId, businessId),
          eq(staffTimeOff.staffId, staffId),
          eq(staffTimeOff.id, timeOffId),
        ),
      );
  }
}
