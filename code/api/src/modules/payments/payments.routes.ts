import type { FastifyPluginAsync } from 'fastify';
import { PaymentsController } from './payments.controller.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import {
  createManualPaymentSchema,
  createPaymentOrderSchema,
  listPaymentsQuerySchema,
  type CreateManualPaymentBody,
  type CreatePaymentOrderBody,
  type ListPaymentsQuery,
} from './payments.schema.js';

const controller = new PaymentsController();

const paymentsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: ListPaymentsQuery }>(
    '/payments',
    { schema: { querystring: listPaymentsQuerySchema }, preHandler: authenticatedTenant('payments.manage') },
    controller.list,
  );

  fastify.get('/payments/summary', { preHandler: authenticatedTenant('payments.manage') }, controller.summary);

  fastify.get<{ Params: { id: string } }>(
    '/payments/:id',
    { preHandler: authenticatedTenant('payments.manage') },
    controller.get,
  );

  fastify.post<{ Body: CreateManualPaymentBody }>(
    '/payments/manual',
    { schema: { body: createManualPaymentSchema }, preHandler: authenticatedTenant('payments.manage') },
    controller.createManualPayment,
  );

  fastify.post<{ Body: CreatePaymentOrderBody }>(
    '/payment-orders',
    { schema: { body: createPaymentOrderSchema }, preHandler: authenticatedTenant('payments.manage') },
    controller.createPaymentOrder,
  );
};

export default paymentsRoutes;
