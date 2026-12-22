import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { db } from '../../db/client.js';
import { MembershipsRepository } from './memberships.repository.js';
import { authenticate } from '../../middlewares/authenticate.js';
import { successResponse } from '../../common/responses/envelope.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';

const selectBusinessSchema = z.object({
  businessId: z.string().uuid(),
});

const membershipsRepo = new MembershipsRepository(db);

const membershipsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/me/businesses', { preHandler: authenticate }, async (request, reply) => {
    if (!request.authUserId) throw AppError.unauthorized();
    const memberships = await membershipsRepo.listForUser(request.authUserId);

    reply.status(200).send(
      successResponse(
        memberships.map((m) => ({
          businessId: m.businessId,
          businessName: m.business.name,
          businessSlug: m.business.slug,
          logoUrl: m.business.logoUrl,
          role: m.roleCode,
          membershipStatus: m.membershipStatus,
        })),
        request.requestId,
      ),
    );
  });

  fastify.post(
    '/me/select-business',
    { schema: { body: selectBusinessSchema }, preHandler: authenticate },
    async (request, reply) => {
      if (!request.authUserId) throw AppError.unauthorized();
      const body = request.body as z.infer<typeof selectBusinessSchema>;

      const membership = await membershipsRepo.findActive(body.businessId, request.authUserId);
      if (!membership) {
        throw AppError.forbidden(ERROR_CODES.BUSINESS_ACCESS_DENIED, 'You do not have access to this business');
      }

      reply.status(200).send(
        successResponse(
          { businessId: body.businessId },
          request.requestId,
          'Use this businessId as the x-business-id header on subsequent requests',
        ),
      );
    },
  );
};

export default membershipsRoutes;
