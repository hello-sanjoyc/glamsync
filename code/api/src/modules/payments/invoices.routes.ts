import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { InvoicesService } from './invoices.service.js';
import { AppointmentsRepository } from '../appointments/appointments.repository.js';
import { BusinessesRepository } from '../settings/businesses.repository.js';
import { SettingsRepository } from '../settings/settings.repository.js';
import { ClientsRepository } from '../clients/clients.repository.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import { paginationQuerySchema } from '../../common/pagination/pagination.js';
import { successResponse, paginatedResponse } from '../../common/responses/envelope.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import { db } from '../../db/client.js';
import { renderInvoiceHtml } from './invoice-pdf.js';

const service = new InvoicesService();
const appointmentsRepo = new AppointmentsRepository(db);
const businessesRepo = new BusinessesRepository(db);
const settingsRepo = new SettingsRepository(db);
const clientsRepo = new ClientsRepository(db);

const createInvoiceBodySchema = z.object({
  appointmentId: z.string().uuid(),
  items: z.array(z.object({
    description: z.string().min(1),
    qty: z.number().int().positive(),
    rate: z.number().nonnegative(),
  })).min(1),
  discountMinor: z.number().int().nonnegative().default(0),
  notes: z.string().optional(),
});

const invoicesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: z.infer<typeof createInvoiceBodySchema> }>(
    '/invoices',
    { schema: { body: createInvoiceBodySchema }, preHandler: authenticatedTenant('payments.manage') },
    async (request, reply) => {
      const { appointmentId, items, discountMinor } = request.body;
      const [appointment, bizSettings] = await Promise.all([
        appointmentsRepo.findById(request.businessId!, appointmentId),
        settingsRepo.getForBusiness(request.businessId!),
      ]);
      if (!appointment) throw AppError.notFound(ERROR_CODES.NOT_FOUND, 'Appointment not found');

      const subtotalMinor = items.reduce((s, i) => s + Math.round(i.qty * i.rate * 100), 0);
      const afterDiscount = Math.max(0, subtotalMinor - discountMinor);

      // Apply business tax setting if enabled
      const taxEnabled = bizSettings?.taxEnabled ?? false;
      const taxPercentage = bizSettings?.taxPercentage ?? 0;
      const taxMinor = taxEnabled && taxPercentage > 0
        ? Math.round(afterDiscount * taxPercentage / 100)
        : 0;
      const totalMinor = afterDiscount + taxMinor;

      const invoice = await service.createWithItems(
        {
          businessId: request.businessId!,
          appointmentId,
          clientId: appointment.clientId,
          currency: appointment.currency,
          subtotalMinor,
          discountMinor,
          taxMinor,
          totalMinor,
        },
        items.map((i) => ({
          description: i.description,
          quantity: i.qty,
          unitPriceMinor: Math.round(i.rate * 100),
          taxMinor: 0,
          totalMinor: Math.round(i.qty * i.rate * 100),
        })),
      );

      reply.status(201).send(successResponse(invoice, request.requestId, 'Invoice created'));
    },
  );

  fastify.get<{ Querystring: z.infer<typeof paginationQuerySchema> }>(
    '/invoices',
    { schema: { querystring: paginationQuerySchema }, preHandler: authenticatedTenant('payments.manage') },
    async (request, reply) => {
      const { rows, total, page, limit } = await service.list(request.businessId!, request.query.page, request.query.limit);
      reply.status(200).send(paginatedResponse(rows, request.requestId, page, limit, total));
    },
  );

  fastify.get<{ Params: { id: string } }>(
    '/invoices/:id',
    { preHandler: authenticatedTenant('payments.manage') },
    async (request, reply) => {
      const invoice = await service.get(request.businessId!, request.params.id);
      reply.status(200).send(successResponse(invoice, request.requestId));
    },
  );

  fastify.get<{ Params: { id: string } }>(
    '/invoices/:id/pdf',
    { preHandler: authenticatedTenant('payments.manage') },
    async (request, reply) => {
      const { invoice, items } = await service.getWithItems(request.businessId!, request.params.id);
      const business = await businessesRepo.findById(request.businessId!);
      const client = business ? await clientsRepo.findById(request.businessId!, invoice.clientId) : undefined;

      const html = renderInvoiceHtml({ invoice, items, business, client });
      reply.header('Content-Type', 'text/html; charset=utf-8').send(html);
    },
  );
};

export default invoicesRoutes;
