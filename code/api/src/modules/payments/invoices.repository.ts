import { and, desc, eq, sql } from 'drizzle-orm';
import type { Database, Executor } from '../../db/client.js';
import { invoices, invoiceItems, type Invoice, type NewInvoice, type InvoiceItem } from '../../db/schema/invoices.js';

export class InvoicesRepository {
  constructor(private readonly db: Database) {}

  async create(
    data: NewInvoice,
    items: Array<{ description: string; quantity: number; unitPriceMinor: number; taxMinor: number; totalMinor: number }>,
    executor: Executor = this.db,
  ): Promise<Invoice> {
    const [row] = await executor.insert(invoices).values(data).returning();
    if (!row) throw new Error('Failed to create invoice');

    if (items.length > 0) {
      await executor.insert(invoiceItems).values(items.map((item) => ({ ...item, invoiceId: row.id })));
    }

    return row;
  }

  async findById(businessId: string, id: string): Promise<Invoice | undefined> {
    const [row] = await this.db
      .select()
      .from(invoices)
      .where(and(eq(invoices.businessId, businessId), eq(invoices.id, id)))
      .limit(1);
    return row;
  }

  async findByAppointmentId(businessId: string, appointmentId: string): Promise<Invoice | undefined> {
    const [row] = await this.db
      .select()
      .from(invoices)
      .where(and(eq(invoices.businessId, businessId), eq(invoices.appointmentId, appointmentId)))
      .limit(1);
    return row;
  }

  async findByIdForUpdate(businessId: string, id: string, executor: Executor): Promise<Invoice | undefined> {
    const [row] = await executor
      .select()
      .from(invoices)
      .where(and(eq(invoices.businessId, businessId), eq(invoices.id, id)))
      .for('update')
      .limit(1);
    return row;
  }

  async getItems(invoiceId: string): Promise<InvoiceItem[]> {
    return this.db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invoiceId));
  }

  async list(businessId: string, offset: number, limit: number): Promise<{ rows: Invoice[]; total: number }> {
    const where = eq(invoices.businessId, businessId);
    const [rows, countResult] = await Promise.all([
      this.db.select().from(invoices).where(where).orderBy(desc(invoices.createdAt)).limit(limit).offset(offset),
      this.db.select({ count: sql<number>`count(*)::int` }).from(invoices).where(where),
    ]);
    return { rows, total: countResult[0]?.count ?? 0 };
  }

  async applyPayment(
    businessId: string,
    invoiceId: string,
    amountMinor: number,
    executor: Executor,
  ): Promise<Invoice | undefined> {
    const invoice = await this.findByIdForUpdate(businessId, invoiceId, executor);
    if (!invoice) return undefined;

    const paidMinor = invoice.paidMinor + amountMinor;
    const balanceMinor = Math.max(0, invoice.totalMinor - paidMinor);
    const status = balanceMinor === 0 ? 'paid' : paidMinor > 0 ? 'partially_paid' : invoice.status;

    const [row] = await executor
      .update(invoices)
      .set({ paidMinor, balanceMinor, status })
      .where(eq(invoices.id, invoiceId))
      .returning();
    return row;
  }

  async applyRefund(
    businessId: string,
    invoiceId: string,
    amountMinor: number,
    executor: Executor,
  ): Promise<Invoice | undefined> {
    const invoice = await this.findByIdForUpdate(businessId, invoiceId, executor);
    if (!invoice) return undefined;

    const paidMinor = Math.max(0, invoice.paidMinor - amountMinor);
    const balanceMinor = Math.max(0, invoice.totalMinor - paidMinor);
    const status = paidMinor === 0 ? 'refunded' : balanceMinor > 0 ? 'partially_paid' : invoice.status;

    const [row] = await executor
      .update(invoices)
      .set({ paidMinor, balanceMinor, status })
      .where(eq(invoices.id, invoiceId))
      .returning();
    return row;
  }
}
