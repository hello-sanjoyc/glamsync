import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { db } from '../../db/client.js';
import { OnboardingService } from './onboarding.service.js';
import { BusinessesRepository } from './businesses.repository.js';
import { MembershipsRepository } from './memberships.repository.js';
import { RolesRepository } from './roles.repository.js';
import { StaffRepository } from './staff.repository.js';
import { UsersRepository } from '../_shared/users/users.repository.js';
import { authenticate } from '../../middlewares/authenticate.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import { routeRateLimit } from '../../common/utils/route-rate-limit.js';
import { successResponse } from '../../common/responses/envelope.js';
import { AppError } from '../../common/errors/app-error.js';
import { ROLES } from '../../config/constants.js';
import { slugify, generateSuffix } from '../../common/utils/slug.js';
import { enqueueEmailJob } from '../../queues/email.queue.js';
import {
  onboardingStartSchema,
  onboardingBusinessSchema,
  onboardingServicesSchema,
  onboardingAvailabilitySchema,
} from './onboarding.schema.js';

const businessesRepo = new BusinessesRepository(db);
const membershipsRepo = new MembershipsRepository(db);
const rolesRepo = new RolesRepository(db);
const staffRepo = new StaffRepository(db);
const usersRepo = new UsersRepository(db);
const service = new OnboardingService();

const onboardingRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post(
    '/onboarding/start',
    {
      schema: { body: onboardingStartSchema },
      preHandler: authenticate,
      config: { rateLimit: routeRateLimit({ max: 5, timeWindow: '10 minutes' }) },
    },
    async (request, reply) => {
      if (!request.authUserId) throw AppError.unauthorized();
      const body = request.body as z.infer<typeof onboardingStartSchema>;

      const ownerRole = await rolesRepo.findSystemRoleByCode(ROLES.BUSINESS_OWNER);
      if (!ownerRole) throw AppError.internal('ROLE_SEED_MISSING', 'System roles have not been seeded');

      const baseSlug = slugify(body.businessName) || 'business';
      let slug = baseSlug;
      let attempt = 0;
      while (await businessesRepo.findBySlug(slug)) {
        attempt += 1;
        slug = `${baseSlug}-${generateSuffix()}`;
        if (attempt > 5) break;
      }

      const business = await db.transaction(async (tx) => {
        const created = await businessesRepo.create(
          {
            ownerUserId: request.authUserId!,
            name: body.businessName,
            slug,
            phone: body.phone,
            address: body.address,
            city: body.city,
            state: body.state,
            countryId: body.countryId,
            postalCode: body.postalCode,
          },
          tx,
        );
        await membershipsRepo.create(
          {
            businessId: created.id,
            userId: request.authUserId!,
            roleId: ownerRole.id,
            membershipStatus: 'active',
            acceptedAt: new Date(),
          },
          tx,
        );
        await staffRepo.create(
          {
            businessId: created.id,
            userId: request.authUserId!,
            displayName: body.ownerName || body.businessName,
            isBookable: true,
            status: 'active',
          },
          tx,
        );
        // Update the owner's display name if provided
        if (body.ownerName) {
          await usersRepo.update(request.authUserId!, { fullName: body.ownerName }, tx);
        }
        return created;
      });

      // Send welcome email to the business owner (fire-and-forget)
      usersRepo.findById(request.authUserId!).then((owner) => {
        if (!owner?.email) return;
        enqueueEmailJob({
          businessId: business.id,
          to: owner.email,
          templateCode: 'business_welcome',
          variables: {
            ownerName: body.ownerName || owner.fullName || 'there',
            businessName: business.name,
            businessCity: body.city ?? null,
          },
        }).catch(() => {/* non-critical */});
      }).catch(() => {/* non-critical */});

      reply.status(201).send(successResponse({ businessId: business.id, slug: business.slug }, request.requestId, 'Business created successfully'));
    },
  );

  fastify.get(
    '/onboarding/status',
    { preHandler: authenticatedTenant() },
    async (request, reply) => {
      const status = await service.getStatus(request.authUserId!, request.businessId!);
      reply.status(200).send(successResponse(status, request.requestId));
    },
  );

  fastify.patch(
    '/onboarding/business',
    {
      schema: { body: onboardingBusinessSchema },
      preHandler: authenticatedTenant(),
    },
    async (request, reply) => {
      const body = request.body as z.infer<typeof onboardingBusinessSchema>;
      const business = await service.updateBusiness(request.authUserId!, request.businessId!, body);
      reply.status(200).send(successResponse(business, request.requestId, 'Business profile updated'));
    },
  );

  fastify.patch(
    '/onboarding/services',
    {
      schema: { body: onboardingServicesSchema },
      preHandler: authenticatedTenant(),
    },
    async (request, reply) => {
      const body = request.body as z.infer<typeof onboardingServicesSchema>;
      const created = await service.updateServices(request.authUserId!, request.businessId!, body);
      reply.status(200).send(successResponse(created, request.requestId, 'Services updated'));
    },
  );

  fastify.patch(
    '/onboarding/availability',
    {
      schema: { body: onboardingAvailabilitySchema },
      preHandler: authenticatedTenant(),
    },
    async (request, reply) => {
      const body = request.body as z.infer<typeof onboardingAvailabilitySchema>;
      const result = await service.updateAvailability(request.authUserId!, request.businessId!, body);
      reply.status(200).send(successResponse(result, request.requestId, 'Availability updated'));
    },
  );

  fastify.post(
    '/onboarding/complete',
    { preHandler: authenticatedTenant() },
    async (request, reply) => {
      const business = await service.complete(request.authUserId!, request.businessId!);
      reply.status(200).send(successResponse(business, request.requestId, 'Onboarding complete'));
    },
  );
};

export default onboardingRoutes;
