import type { FastifyPluginAsync } from 'fastify';
import { ClientsController } from './clients.controller.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import {
  createClientSchema,
  updateClientSchema,
  listClientsQuerySchema,
  type CreateClientBody,
  type UpdateClientBody,
  type ListClientsQuery,
} from './clients.schema.js';
import { db } from '../../db/client.js';
import { appointments, appointmentItems } from '../../db/schema/appointments.js';
import { payments } from '../../db/schema/payments.js';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { successResponse } from '../../common/responses/envelope.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import { ClientsRepository } from './clients.repository.js';

const controller = new ClientsController();
const clientsRepo = new ClientsRepository(db);

const clientsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: CreateClientBody }>(
    '/clients',
    { schema: { body: createClientSchema }, preHandler: authenticatedTenant('clients.manage') },
    controller.create,
  );

  fastify.get<{ Querystring: ListClientsQuery }>(
    '/clients',
    { schema: { querystring: listClientsQuerySchema }, preHandler: authenticatedTenant('clients.view') },
    controller.list,
  );

  fastify.get<{ Params: { id: string } }>(
    '/clients/:id',
    { preHandler: authenticatedTenant('clients.view') },
    controller.get,
  );

  fastify.patch<{ Params: { id: string }; Body: UpdateClientBody }>(
    '/clients/:id',
    { schema: { body: updateClientSchema }, preHandler: authenticatedTenant('clients.manage') },
    controller.update,
  );

  fastify.delete<{ Params: { id: string } }>(
    '/clients/:id',
    { preHandler: authenticatedTenant('clients.manage') },
    controller.remove,
  );

  fastify.get<{ Params: { id: string } }>(
    '/clients/:id/statistics',
    { preHandler: authenticatedTenant('clients.view') },
    controller.statistics,
  );

  fastify.get<{ Params: { id: string } }>(
    '/clients/:id/appointments',
    { preHandler: authenticatedTenant('clients.view') },
    async (request, reply) => {
      await assertClientExists(request.businessId!, request.params.id);
      // Fetch appointments then their first item in one round-trip
      const apptRows = await db
        .select()
        .from(appointments)
        .where(and(eq(appointments.businessId, request.businessId!), eq(appointments.clientId, request.params.id)))
        .orderBy(desc(appointments.startAt));

      const apptIds = apptRows.map((a) => a.id);
      const itemRows = apptIds.length
        ? await db
            .selectDistinctOn([appointmentItems.appointmentId], {
              appointmentId: appointmentItems.appointmentId,
              nameSnapshot: appointmentItems.nameSnapshot,
            })
            .from(appointmentItems)
            .where(inArray(appointmentItems.appointmentId, apptIds))
        : [];

      const nameByAppt = new Map(itemRows.map((r) => [r.appointmentId, r.nameSnapshot]));

      const rows = apptRows.map((a) => ({
        id: a.id,
        appointmentNumber: a.appointmentNumber,
        startAt: a.startAt,
        status: a.status,
        totalMinor: a.totalMinor,
        currency: a.currency,
        paymentStatus: a.paymentStatus,
        primaryServiceName: nameByAppt.get(a.id) ?? null,
      }));

      reply.status(200).send(successResponse(rows, request.requestId));
    },
  );

  fastify.get<{ Params: { id: string } }>(
    '/clients/:id/payments',
    { preHandler: authenticatedTenant('clients.view') },
    async (request, reply) => {
      await assertClientExists(request.businessId!, request.params.id);
      const rows = await db
        .select()
        .from(payments)
        .where(and(eq(payments.businessId, request.businessId!), eq(payments.clientId, request.params.id)))
        .orderBy(desc(payments.createdAt));
      reply.status(200).send(successResponse(rows, request.requestId));
    },
  );

  fastify.get<{ Params: { id: string } }>(
    '/clients/:id/communication-history',
    { preHandler: authenticatedTenant('clients.view') },
    async (request, reply) => {
      await assertClientExists(request.businessId!, request.params.id);
      // Populated once the messaging module (Phase 8) persists outbound/inbound messages per client.
      reply.status(200).send(successResponse([], request.requestId));
    },
  );
};

async function assertClientExists(businessId: string, clientId: string): Promise<void> {
  const client = await clientsRepo.findById(businessId, clientId);
  if (!client) throw AppError.notFound(ERROR_CODES.CLIENT_NOT_FOUND, 'Client not found');
}

export default clientsRoutes;
