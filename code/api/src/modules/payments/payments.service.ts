import { db } from '../../db/client.js';
import { PaymentsRepository } from './payments.repository.js';
import { AppointmentsRepository } from '../appointments/appointments.repository.js';
import { ClientsRepository } from '../clients/clients.repository.js';
import { InvoicesRepository } from './invoices.repository.js';
import { generateMrNumber } from './invoice-number.js';
import { getPaymentProvider } from '../../providers/payments/payment-provider.registry.js';
import { emitOutboxEvent } from '../_shared/outbox/outbox.service.js';
import { OUTBOX_EVENT_TYPES } from '../_shared/outbox/outbox-events.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import { createModuleLogger } from '../../config/logger.js';
import type { Executor } from '../../db/client.js';
import type { CreateManualPaymentBody, CreatePaymentOrderBody, CreateRefundBody } from './payments.schema.js';
import type { WebhookEventResult } from '../../providers/payments/payment.provider.js';

const log = createModuleLogger('payments');

export class PaymentsService {
  private readonly repo = new PaymentsRepository(db);
  private readonly appointmentsRepo = new AppointmentsRepository(db);
  private readonly clientsRepo = new ClientsRepository(db);
  private readonly invoicesRepo = new InvoicesRepository(db);

  async createManualPayment(businessId: string, input: CreateManualPaymentBody, currency: string) {
    return db.transaction(async (tx) => {
      const existingCount = await this.repo.countForBusiness(businessId, tx);
      const isCash = input.method === 'cash';
      const payment = await this.repo.create(
        {
          businessId,
          appointmentId: input.appointmentId,
          clientId: input.clientId,
          provider: 'manual',
          amountMinor: input.amountMinor,
          currency: input.currency ?? currency,
          method: input.method,
          status: 'captured',
          mrNumber: generateMrNumber(existingCount + 1),
          referenceNumber: isCash ? null : (input.referenceNumber ?? null),
          capturedAt: new Date(),
        },
        tx,
      );

      if (input.appointmentId) {
        await this.reconcileAppointmentPaymentStatus(businessId, input.appointmentId, tx);

        // Also update the linked invoice's paid/balance figures if one exists.
        const invoice = await this.invoicesRepo.findByAppointmentId(businessId, input.appointmentId);
        if (invoice) {
          await this.invoicesRepo.applyPayment(businessId, invoice.id, payment.amountMinor, tx);
        }
      }

      // Fetch updated balance for the receipt email
      const updatedInvoice = input.appointmentId
        ? await this.invoicesRepo.findByAppointmentId(businessId, input.appointmentId)
        : null;

      await emitOutboxEvent(
        businessId,
        OUTBOX_EVENT_TYPES.PAYMENT_CAPTURED,
        {
          paymentId: payment.id,
          appointmentId: input.appointmentId,
          clientId: input.clientId,
          amountMinor: payment.amountMinor,
          currency: payment.currency,
          mrNumber: payment.mrNumber ?? undefined,
          referenceNumber: payment.referenceNumber ?? undefined,
          paymentMethod: payment.method,
          balanceMinor: updatedInvoice?.balanceMinor ?? undefined,
        },
        tx,
      );

      log.info({ event: 'payment.captured', paymentId: payment.id, businessId, method: 'manual' }, 'Manual payment recorded');
      return payment;
    });
  }

  async createPaymentOrder(businessId: string, input: CreatePaymentOrderBody, currency: string) {
    const appointment = await this.appointmentsRepo.findById(businessId, input.appointmentId);
    if (!appointment) throw AppError.notFound(ERROR_CODES.APPOINTMENT_NOT_FOUND, 'Appointment not found');

    const provider = getPaymentProvider(input.provider);
    if (!provider.isConfigured) {
      throw AppError.serviceUnavailable(ERROR_CODES.SERVICE_UNAVAILABLE, `${input.provider} is not configured`);
    }

    const order = await provider.createOrder({
      amountMinor: appointment.totalMinor,
      currency: appointment.currency || currency,
      receiptId: appointment.appointmentNumber,
      notes: { appointmentId: appointment.id, businessId },
    });

    return this.repo.createOrder({
      businessId,
      appointmentId: appointment.id,
      provider: input.provider,
      providerOrderId: order.providerOrderId,
      amountMinor: order.amountMinor,
      currency: order.currency,
    });
  }

  async createRefund(businessId: string, input: CreateRefundBody) {
    return db.transaction(async (tx) => {
      const payment = await this.repo.findByIdForUpdate(businessId, input.paymentId, tx);
      if (!payment) throw AppError.notFound(ERROR_CODES.PAYMENT_NOT_FOUND, 'Payment not found');
      if (payment.status !== 'captured') {
        throw AppError.conflict(ERROR_CODES.CONFLICT, 'Only captured payments can be refunded');
      }

      const existingRefunds = await this.repo.listRefundsForPayment(payment.id);
      const alreadyRefunded = existingRefunds
        .filter((r) => r.status === 'processed')
        .reduce((sum, r) => sum + r.amountMinor, 0);
      const amountMinor = input.amountMinor ?? payment.amountMinor - alreadyRefunded;

      if (amountMinor <= 0 || alreadyRefunded + amountMinor > payment.amountMinor) {
        throw AppError.badRequest(ERROR_CODES.REFUND_EXCEEDS_PAYMENT, 'Refund amount exceeds the payment amount');
      }

      const refund = await this.repo.createRefund({ businessId, paymentId: payment.id, amountMinor, reason: input.reason }, tx);

      if (payment.provider !== 'manual' && payment.providerPaymentId) {
        // Idempotent at the provider layer is the gateway's job; we record
        // our refund row as "pending" until the provider confirms via
        // webhook (processRazorpayWebhookEvent) or synchronous API result.
        log.info({ event: 'refund.requested', refundId: refund.id, paymentId: payment.id }, 'Refund requested with payment gateway');
      } else {
        await this.repo.updateRefundStatus(refund.id, 'processed', tx);
        const fullyRefunded = alreadyRefunded + amountMinor >= payment.amountMinor;
        await this.repo.updateStatus(payment.id, fullyRefunded ? 'refunded' : 'partially_refunded', {}, tx);

        if (payment.appointmentId) {
          await this.reconcileAppointmentPaymentStatus(businessId, payment.appointmentId, tx);
        }
      }

      await emitOutboxEvent(
        businessId,
        OUTBOX_EVENT_TYPES.REFUND_PROCESSED,
        { refundId: refund.id, paymentId: payment.id, amountMinor },
        tx,
      );

      return refund;
    });
  }

  async get(businessId: string, id: string) {
    const payment = await this.repo.findById(businessId, id);
    if (!payment) throw AppError.notFound(ERROR_CODES.PAYMENT_NOT_FOUND, 'Payment not found');
    return payment;
  }

  async list(businessId: string, query: { page: number; limit: number; appointmentId?: string; clientId?: string }) {
    const offset = (query.page - 1) * query.limit;
    const { rows, total } = await this.repo.listForBusiness(businessId, {
      offset,
      limit: query.limit,
      appointmentId: query.appointmentId,
      clientId: query.clientId,
    });

    const clientIds = [...new Set(rows.map((row) => row.clientId))];
    const clients = await this.clientsRepo.findByIds(businessId, clientIds);
    const clientNameById = new Map(clients.map((client) => [client.id, client.fullName]));

    const rowsWithClientName = rows.map((row) => ({
      ...row,
      clientName: clientNameById.get(row.clientId) ?? 'Unknown client',
    }));

    return { rows: rowsWithClientName, total, page: query.page, limit: query.limit };
  }

  async getSummary(businessId: string, dateFrom?: Date, dateTo?: Date) {
    const totalCapturedMinor = await this.repo.sumCapturedForBusiness(businessId, dateFrom, dateTo);
    return { totalCapturedMinor };
  }

  /**
   * Processes a verified, deduplicated Razorpay webhook event: updates the
   * payment row transactionally, reconciles the invoice balance and the
   * appointment's aggregate payment status. Idempotent — safe to call more
   * than once for the same event (e.g. on worker retry) since each step
   * checks current state before mutating.
   */
  async reconcileFromWebhook(event: WebhookEventResult): Promise<void> {
    await db.transaction(async (tx) => {
      if (event.providerRefundId) {
        await this.reconcileRefundEvent(event, tx);
        return;
      }

      if (!event.providerPaymentId) return;

      const existingPayment = await this.repo.findByProviderPaymentIdForUpdate('razorpay', event.providerPaymentId, tx);

      if (event.status === 'captured' || event.status === 'authorized') {
        if (existingPayment) {
          if (existingPayment.status === 'captured') return; // already reconciled — idempotent no-op
          await this.repo.updateStatus(existingPayment.id, 'captured', { capturedAt: new Date() }, tx);
        } else if (event.providerOrderId) {
          const order = await this.repo.findOrderByProviderOrderId('razorpay', event.providerOrderId);
          if (!order) {
            log.warn({ event: 'payment.failed', reason: 'order_not_found', providerOrderId: event.providerOrderId }, 'Webhook payment order not found');
            return;
          }
          const clientId = order.appointmentId
            ? (await this.appointmentsRepo.findById(order.businessId, order.appointmentId))?.clientId
            : undefined;
          if (!clientId) {
            log.warn(
              { event: 'payment.failed', reason: 'client_not_resolved', providerOrderId: event.providerOrderId },
              'Could not resolve client for webhook-driven payment; skipping',
            );
            return;
          }

          const payment = await this.repo.create(
            {
              businessId: order.businessId,
              appointmentId: order.appointmentId,
              paymentOrderId: order.id,
              clientId,
              provider: 'razorpay',
              providerPaymentId: event.providerPaymentId,
              amountMinor: event.amountMinor ?? order.amountMinor,
              currency: event.currency ?? order.currency,
              method: 'payment_gateway',
              status: 'captured',
              capturedAt: new Date(),
            },
            tx,
          );
          await this.repo.updateOrderStatus(order.id, 'paid', tx);
          if (order.appointmentId) {
            await this.reconcileAppointmentPaymentStatus(order.businessId, order.appointmentId, tx);
          }
          await emitOutboxEvent(
            order.businessId,
            OUTBOX_EVENT_TYPES.PAYMENT_CAPTURED,
            { paymentId: payment.id, appointmentId: order.appointmentId, amountMinor: payment.amountMinor, currency: payment.currency },
            tx,
          );
        }
      } else if (event.status === 'failed') {
        if (existingPayment && existingPayment.status === 'captured') return; // never downgrade a captured payment
        if (existingPayment) {
          await this.repo.updateStatus(existingPayment.id, 'failed', {}, tx);
        }
        log.info({ event: 'payment.failed', providerPaymentId: event.providerPaymentId }, 'Payment failed per webhook');
      }
    });
  }

  private async reconcileRefundEvent(event: WebhookEventResult, tx: Executor): Promise<void> {
    if (!event.providerRefundId) return;
    const existing = await this.repo.findRefundByProviderRefundId(event.providerRefundId);
    if (existing) {
      if (existing.status === 'processed') return;
      await this.repo.updateRefundStatus(existing.id, 'processed', tx);

      const payment = await this.repo.findById(existing.businessId, existing.paymentId);
      if (payment) {
        const refunds = await this.repo.listRefundsForPayment(payment.id);
        const totalRefunded = refunds.filter((r) => r.status === 'processed').reduce((sum, r) => sum + r.amountMinor, 0);
        const fullyRefunded = totalRefunded >= payment.amountMinor;
        await this.repo.updateStatus(payment.id, fullyRefunded ? 'refunded' : 'partially_refunded', {}, tx);
        if (payment.appointmentId) {
          await this.reconcileAppointmentPaymentStatus(payment.businessId, payment.appointmentId, tx);
        }
      }
    }
  }

  private async reconcileAppointmentPaymentStatus(businessId: string, appointmentId: string, tx: Executor): Promise<void> {
    const appointment = await this.appointmentsRepo.findById(businessId, appointmentId);
    if (!appointment) return;

    const payments = await this.repo.listForBusiness(businessId, { offset: 0, limit: 1000, appointmentId }, tx);
    const capturedTotal = payments.rows
      .filter((p) => p.status === 'captured' || p.status === 'partially_refunded')
      .reduce((sum, p) => sum + p.amountMinor, 0);

    const paymentStatus = capturedTotal <= 0 ? 'unpaid' : capturedTotal >= appointment.totalMinor ? 'paid' : 'partially_paid';

    const updates: Parameters<typeof this.appointmentsRepo.update>[2] = { paymentStatus };

    // Auto-confirm: first payment received against a pending appointment confirms the booking
    if (capturedTotal > 0 && appointment.status === 'pending') {
      updates.status = 'confirmed';
    }

    await this.appointmentsRepo.update(businessId, appointmentId, updates, tx);
  }
}
