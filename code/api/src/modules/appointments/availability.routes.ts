import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { AvailabilityService } from './availability.service.js';
import { BusinessesRepository } from '../settings/businesses.repository.js';
import { resolveDuration } from './duration-resolver.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import { availableSlotsQuerySchema, type AvailableSlotsQuery } from './availability.schema.js';
import { successResponse } from '../../common/responses/envelope.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';

const availabilityService = new AvailabilityService();
const businessesRepo = new BusinessesRepository(db);

const availabilityRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: AvailableSlotsQuery }>(
    '/calendar/availability',
    { schema: { querystring: availableSlotsQuerySchema }, preHandler: authenticatedTenant() },
    async (request, reply) => {
      const business = await businessesRepo.findById(request.businessId!);
      if (!business) throw AppError.notFound(ERROR_CODES.BUSINESS_NOT_FOUND, 'Business not found');

      const { durationMinutes, bufferBeforeMinutes, bufferAfterMinutes } = await resolveDuration(
        request.businessId!,
        { serviceId: request.query.serviceId, packageId: request.query.packageId },
      );

      const slots = await availabilityService.getAvailableSlots({
        businessId: request.businessId!,
        staffId: request.query.staffId,
        date: request.query.date,
        durationMinutes,
        bufferBeforeMinutes,
        bufferAfterMinutes,
        timezone: business.timezone,
      });

      reply.status(200).send(
        successResponse(
          {
            date: request.query.date,
            timezone: business.timezone,
            slots: slots.map((s) => ({ startAt: s.startAt.toISOString(), endAt: s.endAt.toISOString() })),
          },
          request.requestId,
        ),
      );
    },
  );
};

export default availabilityRoutes;
