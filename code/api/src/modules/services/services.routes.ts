import type { FastifyPluginAsync } from 'fastify';
import { ServicesController } from './services.controller.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import {
  createServiceSchema,
  updateServiceSchema,
  updateServiceStatusSchema,
  listServicesQuerySchema,
  createServiceCategorySchema,
  assignStaffServicesSchema,
  type CreateServiceBody,
  type UpdateServiceBody,
  type UpdateServiceStatusBody,
  type ListServicesQuery,
  type CreateServiceCategoryBody,
  type AssignStaffServicesBody,
} from './services.schema.js';

const controller = new ServicesController();

const servicesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: CreateServiceBody }>(
    '/services',
    { schema: { body: createServiceSchema }, preHandler: authenticatedTenant('services.manage') },
    controller.create,
  );

  fastify.get<{ Querystring: ListServicesQuery }>(
    '/services',
    { schema: { querystring: listServicesQuerySchema }, preHandler: authenticatedTenant() },
    controller.list,
  );

  fastify.get<{ Params: { id: string } }>(
    '/services/:id',
    { preHandler: authenticatedTenant() },
    controller.get,
  );

  fastify.patch<{ Params: { id: string }; Body: UpdateServiceBody }>(
    '/services/:id',
    { schema: { body: updateServiceSchema }, preHandler: authenticatedTenant('services.manage') },
    controller.update,
  );

  fastify.patch<{ Params: { id: string }; Body: UpdateServiceStatusBody }>(
    '/services/:id/status',
    { schema: { body: updateServiceStatusSchema }, preHandler: authenticatedTenant('services.manage') },
    controller.updateStatus,
  );

  fastify.delete<{ Params: { id: string } }>(
    '/services/:id',
    { preHandler: authenticatedTenant('services.manage') },
    controller.remove,
  );

  fastify.post<{ Params: { id: string } }>(
    '/services/:id/restore',
    { preHandler: authenticatedTenant('services.manage') },
    controller.restore,
  );

  fastify.get(
    '/service-categories',
    { preHandler: authenticatedTenant() },
    controller.listCategories,
  );

  fastify.post<{ Body: CreateServiceCategoryBody }>(
    '/service-categories',
    { schema: { body: createServiceCategorySchema }, preHandler: authenticatedTenant('services.manage') },
    controller.createCategory,
  );

  fastify.put<{ Params: { id: string }; Body: AssignStaffServicesBody }>(
    '/services/:id/staff',
    { schema: { body: assignStaffServicesSchema }, preHandler: authenticatedTenant('services.manage') },
    controller.assignStaff,
  );

  fastify.get<{ Params: { id: string } }>(
    '/services/:id/staff',
    { preHandler: authenticatedTenant() },
    controller.getAssignedStaff,
  );
};

export default servicesRoutes;
