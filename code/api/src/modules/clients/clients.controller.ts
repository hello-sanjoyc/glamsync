import type { FastifyRequest, FastifyReply } from 'fastify';
import { ClientsService } from './clients.service.js';
import { successResponse, paginatedResponse } from '../../common/responses/envelope.js';
import type { CreateClientBody, UpdateClientBody, ListClientsQuery } from './clients.schema.js';

export class ClientsController {
  private readonly service = new ClientsService();

  create = async (request: FastifyRequest<{ Body: CreateClientBody }>, reply: FastifyReply) => {
    const client = await this.service.create(request.businessId!, request.body);
    reply.status(201).send(successResponse(client, request.requestId, 'Client added successfully'));
  };

  get = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const client = await this.service.get(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(client, request.requestId));
  };

  list = async (request: FastifyRequest<{ Querystring: ListClientsQuery }>, reply: FastifyReply) => {
    const { rows, total, page, limit } = await this.service.list(request.businessId!, request.query);
    reply.status(200).send(paginatedResponse(rows, request.requestId, page, limit, total));
  };

  update = async (
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateClientBody }>,
    reply: FastifyReply,
  ) => {
    const client = await this.service.update(request.businessId!, request.params.id, request.body);
    reply.status(200).send(successResponse(client, request.requestId, 'Client updated'));
  };

  remove = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    await this.service.remove(request.businessId!, request.params.id);
    reply.status(204).send();
  };

  statistics = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const stats = await this.service.getStatistics(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(stats, request.requestId));
  };
}
