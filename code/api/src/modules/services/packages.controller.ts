import type { FastifyRequest, FastifyReply } from 'fastify';
import { PackagesService } from './packages.service.js';
import { successResponse, paginatedResponse } from '../../common/responses/envelope.js';
import type { CreatePackageBody, UpdatePackageBody, ListPackagesQuery } from './packages.schema.js';

export class PackagesController {
  private readonly service = new PackagesService();

  create = async (request: FastifyRequest<{ Body: CreatePackageBody }>, reply: FastifyReply) => {
    const pkg = await this.service.create(request.businessId!, request.body);
    reply.status(201).send(successResponse(pkg, request.requestId, 'Package created'));
  };

  get = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const pkg = await this.service.get(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(pkg, request.requestId));
  };

  list = async (request: FastifyRequest<{ Querystring: ListPackagesQuery }>, reply: FastifyReply) => {
    const { rows, total, page, limit } = await this.service.list(request.businessId!, request.query);
    reply.status(200).send(paginatedResponse(rows, request.requestId, page, limit, total));
  };

  update = async (
    request: FastifyRequest<{ Params: { id: string }; Body: UpdatePackageBody }>,
    reply: FastifyReply,
  ) => {
    const pkg = await this.service.update(request.businessId!, request.params.id, request.body);
    reply.status(200).send(successResponse(pkg, request.requestId, 'Package updated'));
  };

  remove = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    await this.service.remove(request.businessId!, request.params.id);
    reply.status(204).send();
  };
}
