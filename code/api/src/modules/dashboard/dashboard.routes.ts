import type { FastifyPluginAsync } from 'fastify';
import { DashboardService } from './dashboard.service.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import { successResponse } from '../../common/responses/envelope.js';

const service = new DashboardService();

const dashboardRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/dashboard/summary', { preHandler: authenticatedTenant('reports.view') }, async (request, reply) => {
    const [summary, appointments, topServices] = await Promise.all([
      service.getSummary(request.businessId!),
      service.getUpcomingAppointments(request.businessId!, 4),
      service.getTopServices(request.businessId!, 3),
    ]);

    reply.status(200).send(
      successResponse(
        {
          stats: summary.stats,
          appointments,
          topServices,
        },
        request.requestId,
      ),
    );
  });

  fastify.get(
    '/dashboard/upcoming-appointments',
    { preHandler: authenticatedTenant('reports.view') },
    async (request, reply) => {
      const rows = await service.getUpcomingAppointments(request.businessId!);
      reply.status(200).send(successResponse(rows, request.requestId));
    },
  );

  fastify.get(
    '/dashboard/recent-bookings',
    { preHandler: authenticatedTenant('reports.view') },
    async (request, reply) => {
      const rows = await service.getRecentBookings(request.businessId!);
      reply.status(200).send(successResponse(rows, request.requestId));
    },
  );

  fastify.get('/dashboard/top-services', { preHandler: authenticatedTenant('reports.view') }, async (request, reply) => {
    const rows = await service.getTopServices(request.businessId!);
    reply.status(200).send(successResponse(rows, request.requestId));
  });
};

export default dashboardRoutes;
