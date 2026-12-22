import { and, desc, eq, ilike, inArray, isNull, or, sql, type SQL } from 'drizzle-orm';
import type { Database, Executor } from '../../db/client.js';
import { clients, type Client, type NewClient } from '../../db/schema/clients.js';
import { appointments } from '../../db/schema/appointments.js';
import { payments } from '../../db/schema/payments.js';

export interface ClientListFilters {
  search?: string;
  tag?: string;
  offset: number;
  limit: number;
}

export interface ClientStatistics {
  totalBookings: number;
  completedBookings: number;
  lifetimeSpendMinor: number;
  lastVisitAt: Date | null;
}

export class ClientsRepository {
  constructor(private readonly db: Database) {}

  async create(data: NewClient, executor: Executor = this.db): Promise<Client> {
    const [row] = await executor.insert(clients).values(data).returning();
    if (!row) throw new Error('Failed to create client');
    return row;
  }

  async findById(businessId: string, id: string): Promise<Client | undefined> {
    const [row] = await this.db
      .select()
      .from(clients)
      .where(and(eq(clients.businessId, businessId), eq(clients.id, id), isNull(clients.deletedAt)))
      .limit(1);
    return row;
  }

  async findByIds(businessId: string, ids: string[]): Promise<Client[]> {
    if (ids.length === 0) return [];
    return this.db
      .select()
      .from(clients)
      .where(and(eq(clients.businessId, businessId), inArray(clients.id, ids), isNull(clients.deletedAt)));
  }

  async findByPhone(businessId: string, normalizedPhone: string): Promise<Client | undefined> {
    const [row] = await this.db
      .select()
      .from(clients)
      .where(
        and(
          eq(clients.businessId, businessId),
          eq(clients.normalizedPhone, normalizedPhone),
          isNull(clients.deletedAt),
        ),
      )
      .limit(1);
    return row;
  }

  async list(businessId: string, filters: ClientListFilters): Promise<{ rows: Client[]; total: number }> {
    const conditions: SQL[] = [eq(clients.businessId, businessId), isNull(clients.deletedAt)];

    if (filters.search) {
      const term = `%${filters.search}%`;
      conditions.push(
        or(
          ilike(clients.fullName, term),
          ilike(clients.email, term),
          ilike(clients.normalizedPhone, term),
        )!,
      );
    }

    if (filters.tag) {
      conditions.push(sql`${clients.tags} ? ${filters.tag}`);
    }

    const where = and(...conditions);

    const [rows, countResult] = await Promise.all([
      this.db
        .select()
        .from(clients)
        .where(where)
        .orderBy(desc(clients.createdAt))
        .limit(filters.limit)
        .offset(filters.offset),
      this.db.select({ count: sql<number>`count(*)::int` }).from(clients).where(where),
    ]);

    return { rows, total: countResult[0]?.count ?? 0 };
  }

  async update(
    businessId: string,
    id: string,
    data: Partial<NewClient>,
  ): Promise<Client | undefined> {
    const [row] = await this.db
      .update(clients)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(clients.businessId, businessId), eq(clients.id, id), isNull(clients.deletedAt)))
      .returning();
    return row;
  }

  async softDelete(businessId: string, id: string): Promise<void> {
    await this.db
      .update(clients)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(clients.businessId, businessId), eq(clients.id, id)));
  }

  async getStatistics(businessId: string, clientId: string): Promise<ClientStatistics> {
    const [appointmentStats] = await this.db
      .select({
        totalBookings: sql<number>`count(*)::int`,
        completedBookings: sql<number>`count(*) filter (where ${appointments.status} = 'completed')::int`,
        lastVisitAt: sql<Date | null>`max(${appointments.startAt})`,
      })
      .from(appointments)
      .where(and(eq(appointments.businessId, businessId), eq(appointments.clientId, clientId)));

    const [paymentStats] = await this.db
      .select({
        lifetimeSpendMinor: sql<number>`coalesce(sum(${payments.amountMinor}) filter (where ${payments.status} = 'captured'), 0)::int`,
      })
      .from(payments)
      .where(and(eq(payments.businessId, businessId), eq(payments.clientId, clientId)));

    return {
      totalBookings: appointmentStats?.totalBookings ?? 0,
      completedBookings: appointmentStats?.completedBookings ?? 0,
      lifetimeSpendMinor: paymentStats?.lifetimeSpendMinor ?? 0,
      lastVisitAt: appointmentStats?.lastVisitAt ?? null,
    };
  }
}
