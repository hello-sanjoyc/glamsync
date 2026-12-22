import { and, desc, eq, gte, inArray, lte, sql } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { appointments, appointmentItems } from '../../db/schema/appointments.js';
import { payments } from '../../db/schema/payments.js';
import { clients } from '../../db/schema/clients.js';
import { services } from '../../db/schema/services.js';
import { BusinessesRepository } from '../settings/businesses.repository.js';
import { formatInTimezone } from '../../common/dates/timezone.js';

const businessesRepo = new BusinessesRepository(db);

interface DashboardStat {
  label: string;
  value: string;
  change: string;
  icon: string;
}

function startOfTodayUtc(timezone: string): Date {
  const todayLocal = formatInTimezone(new Date(), timezone, 'yyyy-MM-dd');
  return new Date(`${todayLocal}T00:00:00.000Z`);
}

export class DashboardService {
  async getSummary(businessId: string) {
    const business = await businessesRepo.findById(businessId);
    const timezone = business?.timezone ?? 'UTC';

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const dayStart = startOfTodayUtc(timezone);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

    const [totalBookingsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(appointments)
      .where(eq(appointments.businessId, businessId));

    const [todaysAppointmentsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(appointments)
      .where(
        and(
          eq(appointments.businessId, businessId),
          gte(appointments.startAt, dayStart),
          lte(appointments.startAt, dayEnd),
        ),
      );

    const [monthlyRevenueResult] = await db
      .select({ total: sql<number>`coalesce(sum(${payments.amountMinor}), 0)::int` })
      .from(payments)
      .where(
        and(
          eq(payments.businessId, businessId),
          eq(payments.status, 'captured'),
          gte(payments.capturedAt, monthStart),
        ),
      );

    const [newClientsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(clients)
      .where(and(eq(clients.businessId, businessId), gte(clients.createdAt, monthStart)));

    const currency = business?.currency ?? 'INR';
    const monthlyRevenueMinor = monthlyRevenueResult?.total ?? 0;

    const stats: DashboardStat[] = [
      {
        label: 'Total Bookings',
        value: (totalBookingsResult?.count ?? 0).toLocaleString('en-IN'),
        change: '',
        icon: 'bookings',
      },
      {
        label: "Today's Appointments",
        value: String(todaysAppointmentsResult?.count ?? 0).padStart(2, '0'),
        change: '',
        icon: 'calendar',
      },
      {
        label: 'Monthly Revenue',
        value: new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency,
          maximumFractionDigits: 0,
        }).format(monthlyRevenueMinor / 100),
        change: '',
        icon: 'revenue',
      },
      {
        label: 'New Clients',
        value: String(newClientsResult?.count ?? 0),
        change: '',
        icon: 'clients',
      },
    ];

    return { stats };
  }

  private appointmentWithClientSelection() {
    return {
      id: appointments.id,
      appointmentNumber: appointments.appointmentNumber,
      clientId: appointments.clientId,
      clientName: clients.fullName,
      location: appointments.location,
      startAt: appointments.startAt,
      endAt: appointments.endAt,
      status: appointments.status,
      totalMinor: appointments.totalMinor,
      currency: appointments.currency,
    };
  }

  private async withPrimaryServiceName<T extends { id: string }>(rows: T[]) {
    if (rows.length === 0) return rows.map((r) => ({ ...r, primaryServiceName: null as string | null }));
    const ids = rows.map((r) => r.id);
    const items = await db
      .select({ appointmentId: appointmentItems.appointmentId, name: appointmentItems.nameSnapshot })
      .from(appointmentItems)
      .where(inArray(appointmentItems.appointmentId, ids));
    const firstByAppt = new Map<string, string>();
    for (const item of items) {
      if (!firstByAppt.has(item.appointmentId)) firstByAppt.set(item.appointmentId, item.name);
    }
    return rows.map((r) => ({ ...r, primaryServiceName: firstByAppt.get(r.id) ?? null }));
  }

  async getUpcomingAppointments(businessId: string, limit = 4) {
    const rows = await db
      .select(this.appointmentWithClientSelection())
      .from(appointments)
      .innerJoin(clients, eq(clients.id, appointments.clientId))
      .where(and(eq(appointments.businessId, businessId), gte(appointments.startAt, new Date())))
      .orderBy(appointments.startAt)
      .limit(limit);
    return this.withPrimaryServiceName(rows);
  }

  async getRecentBookings(businessId: string, limit = 3) {
    const rows = await db
      .select(this.appointmentWithClientSelection())
      .from(appointments)
      .innerJoin(clients, eq(clients.id, appointments.clientId))
      .where(eq(appointments.businessId, businessId))
      .orderBy(desc(appointments.createdAt))
      .limit(limit);
    return this.withPrimaryServiceName(rows);
  }

  async getTopServices(businessId: string, limit = 3) {
    const rows = await db
      .select({
        serviceId: appointmentItems.serviceId,
        name: services.name,
        bookingCount: sql<number>`count(*)::int`,
      })
      .from(appointmentItems)
      .innerJoin(appointments, eq(appointments.id, appointmentItems.appointmentId))
      .innerJoin(services, eq(services.id, appointmentItems.serviceId))
      .where(and(eq(appointmentItems.businessId, businessId), eq(appointments.status, 'completed')))
      .groupBy(appointmentItems.serviceId, services.name)
      .orderBy(desc(sql`count(*)`))
      .limit(limit);

    return rows;
  }
}
