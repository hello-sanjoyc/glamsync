import type { FastifyPluginAsync } from 'fastify';
import { AppointmentsController } from './appointments.controller.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import { checkIdempotencyKey } from '../../middlewares/idempotency.js';
import {
  createAppointmentSchema,
  updateAppointmentSchema,
  updateStatusSchema,
  rescheduleAppointmentSchema,
  cancelAppointmentSchema,
  listAppointmentsQuerySchema,
  type CreateAppointmentBody,
  type UpdateAppointmentBody,
  type UpdateStatusBody,
  type RescheduleAppointmentBody,
  type CancelAppointmentBody,
  type ListAppointmentsQuery,
} from './appointments.schema.js';

const controller = new AppointmentsController();

const appointmentsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: CreateAppointmentBody }>(
    '/appointments',
    {
      schema: { body: createAppointmentSchema },
      preHandler: [...authenticatedTenant('appointments.manage'), checkIdempotencyKey],
    },
    controller.create,
  );

  fastify.get<{ Querystring: ListAppointmentsQuery }>(
    '/appointments',
    { schema: { querystring: listAppointmentsQuerySchema }, preHandler: authenticatedTenant('appointments.view') },
    controller.list,
  );

  fastify.get<{ Params: { id: string } }>(
    '/appointments/:id',
    { preHandler: authenticatedTenant('appointments.view') },
    controller.get,
  );

  fastify.patch<{ Params: { id: string }; Body: UpdateAppointmentBody }>(
    '/appointments/:id',
    { schema: { body: updateAppointmentSchema }, preHandler: authenticatedTenant('appointments.manage') },
    controller.update,
  );

  fastify.patch<{ Params: { id: string }; Body: UpdateStatusBody }>(
    '/appointments/:id/status',
    { schema: { body: updateStatusSchema }, preHandler: authenticatedTenant('appointments.manage') },
    controller.updateStatus,
  );

  fastify.post<{ Params: { id: string } }>(
    '/appointments/:id/confirm',
    { preHandler: authenticatedTenant('appointments.manage') },
    controller.confirm,
  );

  fastify.post<{ Params: { id: string }; Body: RescheduleAppointmentBody }>(
    '/appointments/:id/reschedule',
    { schema: { body: rescheduleAppointmentSchema }, preHandler: authenticatedTenant('appointments.manage') },
    controller.reschedule,
  );

  fastify.post<{ Params: { id: string }; Body: CancelAppointmentBody }>(
    '/appointments/:id/cancel',
    { schema: { body: cancelAppointmentSchema }, preHandler: authenticatedTenant('appointments.manage') },
    controller.cancel,
  );

  fastify.post<{ Params: { id: string } }>(
    '/appointments/:id/complete',
    { preHandler: authenticatedTenant('appointments.manage') },
    controller.complete,
  );

  fastify.post<{ Params: { id: string } }>(
    '/appointments/:id/no-show',
    { preHandler: authenticatedTenant('appointments.manage') },
    controller.noShow,
  );

  fastify.get<{ Params: { id: string } }>(
    '/appointments/:id/history',
    { preHandler: authenticatedTenant('appointments.view') },
    controller.history,
  );
};

export default appointmentsRoutes;
