import { and, desc, eq, sql } from 'drizzle-orm';
import type { Database, Executor } from '../../db/client.js';
import { payments, paymentOrders, type Payment, type NewPayment, type PaymentOrder } from '../../db/schema/payments.js';
import { refunds, type Refund } from '../../db/schema/payments.js';

export class PaymentsRepository {
  constructor(private readonly db: Database) {}

  async createOrder(
    data: {
      businessId: string;
      appointmentId?: string;
      provider: string;
      providerOrderId: string;
      amountMinor: number;
      currency: string;
    },
    executor: Executor = this.db,
  ): Promise<PaymentOrder> {
    const [row] = await executor.insert(paymentOrders).values(data).returning();
    if (!row) throw new Error('Failed to create payment order');
    return row;
  }

  async findOrderByProviderOrderId(provider: string, providerOrderId: string): Promise<PaymentOrder | undefined> {
    const [row] = await this.db
      .select()
      .from(paymentOrders)
      .where(and(eq(paymentOrders.provider, provider), eq(paymentOrders.providerOrderId, providerOrderId)))
      .limit(1);
    return row;
  }

  async updateOrderStatus(id: string, status: string, executor: Executor = this.db): Promise<void> {
    await executor.update(paymentOrders).set({ status }).where(eq(paymentOrders.id, id));
  }

  async create(data: NewPayment, executor: Executor = this.db): Promise<Payment> {
    const [row] = await executor.insert(payments).values(data).returning();
    if (!row) throw new Error('Failed to create payment');
    return row;
  }

  async findById(businessId: string, id: string): Promise<Payment | undefined> {
    const [row] = await this.db
      .select()
      .from(payments)
      .where(and(eq(payments.businessId, businessId), eq(payments.id, id)))
      .limit(1);
    return row;
  }

  async findByProviderPaymentId(provider: string, providerPaymentId: string): Promise<Payment | undefined> {
    const [row] = await this.db
      .select()
      .from(payments)
      .where(and(eq(payments.provider, provider), eq(payments.providerPaymentId, providerPaymentId)))
      .limit(1);
    return row;
  }

  async findByIdForUpdate(businessId: string, id: string, executor: Executor): Promise<Payment | undefined> {
    const [row] = await executor
      .select()
      .from(payments)
      .where(and(eq(payments.businessId, businessId), eq(payments.id, id)))
      .for('update')
      .limit(1);
    return row;
  }

  async findByProviderPaymentIdForUpdate(
    provider: string,
    providerPaymentId: string,
    executor: Executor,
  ): Promise<Payment | undefined> {
    const [row] = await executor
      .select()
      .from(payments)
      .where(and(eq(payments.provider, provider), eq(payments.providerPaymentId, providerPaymentId)))
      .for('update')
      .limit(1);
    return row;
  }

  async updateStatus(
    id: string,
    status: string,
    extra: Partial<NewPayment> = {},
    executor: Executor = this.db,
  ): Promise<Payment | undefined> {
    const [row] = await executor
      .update(payments)
      .set({ status, ...extra, updatedAt: new Date() })
      .where(eq(payments.id, id))
      .returning();
    return row;
  }

  async listForBusiness(
    businessId: string,
    filters: { offset: number; limit: number; appointmentId?: string; clientId?: string },
    executor: Executor = this.db,
  ): Promise<{ rows: Payment[]; total: number }> {
    const conditions = [eq(payments.businessId, businessId)];
    if (filters.appointmentId) conditions.push(eq(payments.appointmentId, filters.appointmentId));
    if (filters.clientId) conditions.push(eq(payments.clientId, filters.clientId));
    const where = and(...conditions);

    const [rows, countResult] = await Promise.all([
      executor.select().from(payments).where(where).orderBy(desc(payments.createdAt)).limit(filters.limit).offset(filters.offset),
      executor.select({ count: sql<number>`count(*)::int` }).from(payments).where(where),
    ]);
    return { rows, total: countResult[0]?.count ?? 0 };
  }

  async countForBusiness(businessId: string, executor: Executor = this.db): Promise<number> {
    const [result] = await executor
      .select({ count: sql<number>`count(*)::int` })
      .from(payments)
      .where(eq(payments.businessId, businessId));
    return result?.count ?? 0;
  }

  async sumCapturedForBusiness(businessId: string, dateFrom?: Date, dateTo?: Date): Promise<number> {
    const conditions = [eq(payments.businessId, businessId), eq(payments.status, 'captured')];
    if (dateFrom) conditions.push(sql`${payments.capturedAt} >= ${dateFrom}`);
    if (dateTo) conditions.push(sql`${payments.capturedAt} <= ${dateTo}`);

    const [result] = await this.db
      .select({ total: sql<number>`coalesce(sum(${payments.amountMinor}), 0)::int` })
      .from(payments)
      .where(and(...conditions));
    return result?.total ?? 0;
  }

  async createRefund(
    data: { businessId: string; paymentId: string; amountMinor: number; providerRefundId?: string; reason?: string },
    executor: Executor = this.db,
  ): Promise<Refund> {
    const [row] = await executor.insert(refunds).values(data).returning();
    if (!row) throw new Error('Failed to create refund');
    return row;
  }

  async findRefundByProviderRefundId(providerRefundId: string): Promise<Refund | undefined> {
    const [row] = await this.db.select().from(refunds).where(eq(refunds.providerRefundId, providerRefundId)).limit(1);
    return row;
  }

  async updateRefundStatus(id: string, status: string, executor: Executor = this.db): Promise<void> {
    await executor.update(refunds).set({ status, updatedAt: new Date() }).where(eq(refunds.id, id));
  }

  async listRefundsForPayment(paymentId: string): Promise<Refund[]> {
    return this.db.select().from(refunds).where(eq(refunds.paymentId, paymentId));
  }
}
