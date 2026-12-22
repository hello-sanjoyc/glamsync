import type { FastifyPluginAsync } from 'fastify';
import { StaffController } from './staff.controller.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import {
  createStaffSchema,
  updateStaffSchema,
  setWorkingHoursSchema,
  setBreaksSchema,
  createTimeOffSchema,
  type CreateStaffBody,
  type UpdateStaffBody,
  type SetWorkingHoursBody,
  type SetBreaksBody,
  type CreateTimeOffBody,
} from './staff.schema.js';

const controller = new StaffController();

const staffRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: CreateStaffBody }>(
    '/staff',
    { schema: { body: createStaffSchema }, preHandler: authenticatedTenant('staff.manage') },
    controller.create,
  );

  fastify.get('/staff', { preHandler: authenticatedTenant() }, controller.list);

  fastify.get<{ Params: { id: string } }>(
    '/staff/:id',
    { preHandler: authenticatedTenant() },
    controller.get,
  );

  fastify.patch<{ Params: { id: string }; Body: UpdateStaffBody }>(
    '/staff/:id',
    { schema: { body: updateStaffSchema }, preHandler: authenticatedTenant('staff.manage') },
    controller.update,
  );

  fastify.delete<{ Params: { id: string } }>(
    '/staff/:id',
    { preHandler: authenticatedTenant('staff.manage') },
    controller.remove,
  );

  fastify.get<{ Params: { id: string } }>(
    '/staff/:id/working-hours',
    { preHandler: authenticatedTenant() },
    controller.getWorkingHours,
  );

  fastify.put<{ Params: { id: string }; Body: SetWorkingHoursBody }>(
    '/staff/:id/working-hours',
    { schema: { body: setWorkingHoursSchema }, preHandler: authenticatedTenant('staff.manage') },
    controller.setWorkingHours,
  );

  fastify.get<{ Params: { id: string } }>(
    '/staff/:id/breaks',
    { preHandler: authenticatedTenant() },
    controller.getBreaks,
  );

  fastify.put<{ Params: { id: string }; Body: SetBreaksBody }>(
    '/staff/:id/breaks',
    { schema: { body: setBreaksSchema }, preHandler: authenticatedTenant('staff.manage') },
    controller.setBreaks,
  );

  fastify.get<{ Params: { id: string } }>(
    '/staff/:id/time-off',
    { preHandler: authenticatedTenant() },
    controller.listTimeOff,
  );

  fastify.post<{ Params: { id: string }; Body: CreateTimeOffBody }>(
    '/staff/:id/time-off',
    { schema: { body: createTimeOffSchema }, preHandler: authenticatedTenant('staff.manage') },
    controller.createTimeOff,
  );

  fastify.delete<{ Params: { id: string; timeOffId: string } }>(
    '/staff/:id/time-off/:timeOffId',
    { preHandler: authenticatedTenant('staff.manage') },
    controller.removeTimeOff,
  );
};

export default staffRoutes;
