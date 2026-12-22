import { db } from '../../db/client.js';
import { InvoicesRepository } from './invoices.repository.js';
import { generateInvoiceNumber } from './invoice-number.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import type { Executor } from '../../db/client.js';
import type { Appointment, AppointmentItem } from '../../db/schema/appointments.js';
import type { BusinessSettings } from '../../db/schema/settings.js';

export class InvoicesService {
  private readonly repo = new InvoicesRepository(db);

  /**
   * Creates an invoice from an already-priced appointment (totals already
   * computed server-side at booking time) plus its frozen line-item
   * snapshots. Idempotent per appointment — returns the existing invoice if
   * one was already generated for it.
   */
  async createFromAppointment(
    appointment: Appointment,
    items: AppointmentItem[],
    settings: BusinessSettings | undefined,
    executor: Executor = db,
  ) {
    const existing = await this.repo.findByAppointmentId(appointment.businessId, appointment.id);
    if (existing) return existing;

    const dueAt = settings
      ? new Date(Date.now() + (settings.cancellationWindowHours || 24) * 60 * 60 * 1000)
      : undefined;

    return this.repo.create(
      {
        businessId: appointment.businessId,
        appointmentId: appointment.id,
        clientId: appointment.clientId,
        invoiceNumber: generateInvoiceNumber(),
        currency: appointment.currency,
        subtotalMinor: appointment.subtotalMinor,
        discountMinor: appointment.discountMinor,
        taxMinor: appointment.taxMinor,
        totalMinor: appointment.totalMinor,
        paidMinor: 0,
        balanceMinor: appointment.totalMinor,
        status: 'issued',
        issuedAt: new Date(),
        dueAt,
      },
      items.map((item) => ({
        description: item.nameSnapshot,
        quantity: item.quantity,
        unitPriceMinor: item.unitPriceMinor,
        taxMinor: 0,
        totalMinor: item.lineTotalMinor,
      })),
      executor,
    );
  }

  async createWithItems(
    data: {
      businessId: string;
      appointmentId: string;
      clientId: string;
      currency: string;
      subtotalMinor: number;
      discountMinor: number;
      taxMinor: number;
      totalMinor: number;
    },
    items: Array<{ description: string; quantity: number; unitPriceMinor: number; taxMinor: number; totalMinor: number }>,
  ) {
    return this.repo.create(
      {
        businessId: data.businessId,
        appointmentId: data.appointmentId,
        clientId: data.clientId,
        invoiceNumber: generateInvoiceNumber(),
        currency: data.currency,
        subtotalMinor: data.subtotalMinor,
        discountMinor: data.discountMinor,
        taxMinor: data.taxMinor,
        totalMinor: data.totalMinor,
        paidMinor: 0,
        balanceMinor: data.totalMinor,
        status: 'issued',
        issuedAt: new Date(),
      },
      items,
    );
  }

  async get(businessId: string, id: string) {
    const invoice = await this.repo.findById(businessId, id);
    if (!invoice) throw AppError.notFound(ERROR_CODES.INVOICE_NOT_FOUND, 'Invoice not found');
    const items = await this.repo.getItems(id);
    return { ...invoice, items };
  }

  async getWithItems(businessId: string, id: string) {
    const invoice = await this.repo.findById(businessId, id);
    if (!invoice) throw AppError.notFound(ERROR_CODES.INVOICE_NOT_FOUND, 'Invoice not found');
    const items = await this.repo.getItems(id);
    return { invoice, items };
  }

  async list(businessId: string, page: number, limit: number) {
    const offset = (page - 1) * limit;
    const { rows, total } = await this.repo.list(businessId, offset, limit);
    return { rows, total, page, limit };
  }

  async applyPayment(businessId: string, invoiceId: string, amountMinor: number, executor: Executor) {
    return this.repo.applyPayment(businessId, invoiceId, amountMinor, executor);
  }

  async applyRefund(businessId: string, invoiceId: string, amountMinor: number, executor: Executor) {
    return this.repo.applyRefund(businessId, invoiceId, amountMinor, executor);
  }
}
