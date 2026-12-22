import type { FastifyPluginAsync } from 'fastify';
import { PublicBookingService } from './public-booking.service.js';
import { routeRateLimit } from '../../../common/utils/route-rate-limit.js';
import { successResponse } from '../../../common/responses/envelope.js';
import {
  publicAvailabilityQuerySchema,
  publicCreateAppointmentSchema,
  publicManageBookingSchema,
  publicRescheduleBookingSchema,
  type PublicAvailabilityQuery,
  type PublicCreateAppointmentBody,
  type PublicManageBookingBody,
  type PublicRescheduleBookingBody,
} from './public-booking.schema.js';

const service = new PublicBookingService();

const publicBookingRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Params: { slug: string } }>(
    '/public/businesses/:slug',
    { config: { rateLimit: routeRateLimit({ max: 60, timeWindow: '1 minute' }) } },
    async (request, reply) => {
      const business = await service.getBusinessBySlug(request.params.slug);
      reply.status(200).send(
        successResponse(
          {
            id: business.id,
            name: business.name,
            slug: business.slug,
            businessType: business.businessType,
            logoUrl: business.logoUrl,
            coverImageUrl: business.coverImageUrl,
            description: business.description,
            city: business.city,
            state: business.state,
            countryId: business.countryId,
            timezone: business.timezone,
            currency: business.currency,
          },
          request.requestId,
        ),
      );
    },
  );

  fastify.get<{ Params: { slug: string } }>(
    '/public/businesses/:slug/services',
    { config: { rateLimit: routeRateLimit({ max: 60, timeWindow: '1 minute' }) } },
    async (request, reply) => {
      const business = await service.getBusinessBySlug(request.params.slug);
      const services = await service.listPublicServices(business.id);
      reply.status(200).send(successResponse(services, request.requestId));
    },
  );

  fastify.get<{ Params: { slug: string } }>(
    '/public/businesses/:slug/packages',
    { config: { rateLimit: routeRateLimit({ max: 60, timeWindow: '1 minute' }) } },
    async (request, reply) => {
      const business = await service.getBusinessBySlug(request.params.slug);
      const packages = await service.listPublicPackages(business.id);
      reply.status(200).send(successResponse(packages, request.requestId));
    },
  );

  fastify.get<{ Params: { slug: string }; Querystring: PublicAvailabilityQuery }>(
    '/public/businesses/:slug/availability',
    {
      schema: { querystring: publicAvailabilityQuerySchema },
      config: { rateLimit: routeRateLimit({ max: 60, timeWindow: '1 minute' }) },
    },
    async (request, reply) => {
      const business = await service.getBusinessBySlug(request.params.slug);
      const result = await service.getPublicAvailability(business.id, request.query.staffId, request.query.date, {
        serviceId: request.query.serviceId,
        packageId: request.query.packageId,
      });
      reply.status(200).send(
        successResponse(
          {
            timezone: result.timezone,
            slots: result.slots.map((s) => ({ startAt: s.startAt.toISOString(), endAt: s.endAt.toISOString() })),
          },
          request.requestId,
        ),
      );
    },
  );

  fastify.post<{ Params: { slug: string }; Body: PublicCreateAppointmentBody }>(
    '/public/businesses/:slug/appointments',
    {
      schema: { body: publicCreateAppointmentSchema },
      config: { rateLimit: routeRateLimit({ max: 10, timeWindow: '10 minutes' }) },
    },
    async (request, reply) => {
      const result = await service.createBooking(request.params.slug, request.body);
      reply.status(201).send(
        successResponse(
          {
            reference: result.reference,
            managementToken: result.managementToken,
            appointment: {
              id: result.appointment.id,
              appointmentNumber: result.appointment.appointmentNumber,
              startAt: result.appointment.startAt,
              endAt: result.appointment.endAt,
              status: result.appointment.status,
            },
          },
          request.requestId,
          'Booking created. Save your reference and management token to manage this booking later.',
        ),
      );
    },
  );

  fastify.get<{ Params: { reference: string } }>(
    '/public/bookings/:reference',
    { config: { rateLimit: routeRateLimit({ max: 30, timeWindow: '1 minute' }) } },
    async (request, reply) => {
      const appointment = await service.getBookingByReference(request.params.reference);
      reply.status(200).send(
        successResponse(
          {
            appointmentNumber: appointment.appointmentNumber,
            startAt: appointment.startAt,
            endAt: appointment.endAt,
            status: appointment.status,
            totalMinor: appointment.totalMinor,
            currency: appointment.currency,
          },
          request.requestId,
        ),
      );
    },
  );

  fastify.post<{ Params: { reference: string }; Body: PublicManageBookingBody }>(
    '/public/bookings/:reference/cancel',
    {
      schema: { body: publicManageBookingSchema },
      config: { rateLimit: routeRateLimit({ max: 10, timeWindow: '10 minutes' }) },
    },
    async (request, reply) => {
      const appointment = await service.cancelBooking(request.params.reference, request.body.token);
      reply.status(200).send(successResponse({ status: appointment.status }, request.requestId));
    },
  );

  fastify.post<{ Params: { reference: string }; Body: PublicRescheduleBookingBody }>(
    '/public/bookings/:reference/reschedule',
    {
      schema: { body: publicRescheduleBookingSchema },
      config: { rateLimit: routeRateLimit({ max: 10, timeWindow: '10 minutes' }) },
    },
    async (request, reply) => {
      const appointment = await service.rescheduleBooking(
        request.params.reference,
        request.body.token,
        new Date(request.body.startAt),
      );
      reply
        .status(200)
        .send(successResponse({ startAt: appointment.startAt, endAt: appointment.endAt, status: appointment.status }, request.requestId));
    },
  );
};

export default publicBookingRoutes;
