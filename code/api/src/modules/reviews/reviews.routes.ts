import type { FastifyPluginAsync } from 'fastify';
import { ReviewsController } from './reviews.controller.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import { replyToReviewSchema } from './reviews.schema.js';
import type { ReplyToReviewBody } from './reviews.schema.js';

const controller = new ReviewsController();

const reviewsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/reviews', { preHandler: authenticatedTenant() }, controller.list);

  fastify.get('/reviews/summary', { preHandler: authenticatedTenant() }, controller.summary);

  fastify.get<{ Params: { id: string } }>(
    '/reviews/:id',
    { preHandler: authenticatedTenant() },
    controller.get,
  );

  fastify.post<{ Params: { id: string }; Body: ReplyToReviewBody }>(
    '/reviews/:id/reply',
    { schema: { body: replyToReviewSchema }, preHandler: authenticatedTenant() },
    controller.reply,
  );
};

export default reviewsRoutes;
