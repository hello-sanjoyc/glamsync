import type { FastifyRequest, FastifyReply } from 'fastify';
import { MarketingService } from './marketing.service.js';
import { successResponse } from '../../common/responses/envelope.js';
import { AppError } from '../../common/errors/app-error.js';
import type { CreateCampaignBody, UpdateCampaignBody } from './marketing.schema.js';

export class MarketingController {
  private readonly service = new MarketingService();

  list = async (request: FastifyRequest, reply: FastifyReply) => {
    const campaigns = await this.service.list(request.businessId!);
    reply.status(200).send(successResponse(campaigns, request.requestId));
  };

  get = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const campaign = await this.service.get(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(campaign, request.requestId));
  };

  create = async (
    request: FastifyRequest<{ Body: CreateCampaignBody }>,
    reply: FastifyReply,
  ) => {
    if (!request.authUserId) throw AppError.unauthorized();
    const campaign = await this.service.create(request.businessId!, request.authUserId, request.body);
    reply.status(201).send(successResponse(campaign, request.requestId));
  };

  update = async (
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateCampaignBody }>,
    reply: FastifyReply,
  ) => {
    const campaign = await this.service.update(request.businessId!, request.params.id, request.body);
    reply.status(200).send(successResponse(campaign, request.requestId));
  };

  remove = async (
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply,
  ) => {
    await this.service.remove(request.businessId!, request.params.id);
    reply.status(204).send();
  };
}
