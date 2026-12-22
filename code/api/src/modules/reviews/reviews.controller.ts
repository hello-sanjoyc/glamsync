import type { FastifyRequest, FastifyReply } from 'fastify';
import { ReviewsService } from './reviews.service.js';
import { successResponse } from '../../common/responses/envelope.js';
import type { ReplyToReviewBody } from './reviews.schema.js';

export class ReviewsController {
  private readonly service = new ReviewsService();

  list = async (request: FastifyRequest, reply: FastifyReply) => {
    const list = await this.service.list(request.businessId!);
    reply.status(200).send(successResponse(list, request.requestId));
  };

  get = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const review = await this.service.get(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(review, request.requestId));
  };

  summary = async (request: FastifyRequest, reply: FastifyReply) => {
    const data = await this.service.summary(request.businessId!);
    reply.status(200).send(successResponse(data, request.requestId));
  };

  reply = async (
    request: FastifyRequest<{ Params: { id: string }; Body: ReplyToReviewBody }>,
    reply: FastifyReply,
  ) => {
    const review = await this.service.reply(
      request.businessId!,
      request.params.id,
      request.body.businessReply,
    );
    reply.status(200).send(successResponse(review, request.requestId));
  };
}
