import type { FastifyPluginAsync } from 'fastify';
import { PackagesController } from './packages.controller.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import {
  createPackageSchema,
  updatePackageSchema,
  listPackagesQuerySchema,
  type CreatePackageBody,
  type UpdatePackageBody,
  type ListPackagesQuery,
} from './packages.schema.js';

const controller = new PackagesController();

const packagesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: CreatePackageBody }>(
    '/packages',
    { schema: { body: createPackageSchema }, preHandler: authenticatedTenant('services.manage') },
    controller.create,
  );

  fastify.get<{ Querystring: ListPackagesQuery }>(
    '/packages',
    { schema: { querystring: listPackagesQuerySchema }, preHandler: authenticatedTenant() },
    controller.list,
  );

  fastify.get<{ Params: { id: string } }>(
    '/packages/:id',
    { preHandler: authenticatedTenant() },
    controller.get,
  );

  fastify.patch<{ Params: { id: string }; Body: UpdatePackageBody }>(
    '/packages/:id',
    { schema: { body: updatePackageSchema }, preHandler: authenticatedTenant('services.manage') },
    controller.update,
  );

  fastify.delete<{ Params: { id: string } }>(
    '/packages/:id',
    { preHandler: authenticatedTenant('services.manage') },
    controller.remove,
  );
};

export default packagesRoutes;
