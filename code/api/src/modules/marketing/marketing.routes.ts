import type { FastifyPluginAsync } from 'fastify';
import { MarketingController } from './marketing.controller.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import { createCampaignSchema, updateCampaignSchema } from './marketing.schema.js';
import type { CreateCampaignBody, UpdateCampaignBody } from './marketing.schema.js';

const controller = new MarketingController();

const marketingRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/marketing/campaigns', { preHandler: authenticatedTenant() }, controller.list);

  fastify.get<{ Params: { id: string } }>(
    '/marketing/campaigns/:id',
    { preHandler: authenticatedTenant() },
    controller.get,
  );

  fastify.post<{ Body: CreateCampaignBody }>(
    '/marketing/campaigns',
    { schema: { body: createCampaignSchema }, preHandler: authenticatedTenant() },
    controller.create,
  );

  fastify.patch<{ Params: { id: string }; Body: UpdateCampaignBody }>(
    '/marketing/campaigns/:id',
    { schema: { body: updateCampaignSchema }, preHandler: authenticatedTenant() },
    controller.update,
  );

  fastify.delete<{ Params: { id: string } }>(
    '/marketing/campaigns/:id',
    { preHandler: authenticatedTenant() },
    controller.remove,
  );
};

export default marketingRoutes;
