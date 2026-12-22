import type { FastifyPluginAsync } from 'fastify';
import { PaymentsService } from '../payments/payments.service.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import { createRefundSchema, type CreateRefundBody } from '../payments/payments.schema.js';
import { successResponse } from '../../common/responses/envelope.js';

const service = new PaymentsService();

const refundsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: CreateRefundBody }>(
    '/refunds',
    { schema: { body: createRefundSchema }, preHandler: authenticatedTenant('payments.manage') },
    async (request, reply) => {
      const refund = await service.createRefund(request.businessId!, request.body);
      reply.status(201).send(successResponse(refund, request.requestId, 'Refund processed'));
    },
  );
};

export default refundsRoutes;
