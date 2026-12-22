import type { FastifyRequest, FastifyReply } from 'fastify';
import { ServicesService } from './services.service.js';
import { successResponse, paginatedResponse } from '../../common/responses/envelope.js';
import type {
  CreateServiceBody,
  UpdateServiceBody,
  UpdateServiceStatusBody,
  ListServicesQuery,
  CreateServiceCategoryBody,
  AssignStaffServicesBody,
} from './services.schema.js';

export class ServicesController {
  private readonly service = new ServicesService();

  create = async (request: FastifyRequest<{ Body: CreateServiceBody }>, reply: FastifyReply) => {
    const service = await this.service.create(request.businessId!, request.body);
    reply.status(201).send(successResponse(service, request.requestId, 'Service created'));
  };

  get = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const service = await this.service.get(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(service, request.requestId));
  };

  list = async (request: FastifyRequest<{ Querystring: ListServicesQuery }>, reply: FastifyReply) => {
    const { rows, total, page, limit } = await this.service.list(request.businessId!, request.query);
    reply.status(200).send(paginatedResponse(rows, request.requestId, page, limit, total));
  };

  update = async (
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateServiceBody }>,
    reply: FastifyReply,
  ) => {
    const service = await this.service.update(request.businessId!, request.params.id, request.body);
    reply.status(200).send(successResponse(service, request.requestId, 'Service updated'));
  };

  updateStatus = async (
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateServiceStatusBody }>,
    reply: FastifyReply,
  ) => {
    const service = await this.service.updateStatus(
      request.businessId!,
      request.params.id,
      request.body.isActive,
    );
    reply.status(200).send(successResponse(service, request.requestId, request.body.isActive ? 'Service activated' : 'Service deactivated'));
  };

  remove = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    await this.service.remove(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(null, request.requestId, 'Service deleted'));
  };

  restore = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const service = await this.service.restore(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(service, request.requestId, 'Service restored'));
  };

  listCategories = async (request: FastifyRequest, reply: FastifyReply) => {
    const categories = await this.service.listCategories(request.businessId!);
    reply.status(200).send(successResponse(categories, request.requestId));
  };

  createCategory = async (
    request: FastifyRequest<{ Body: CreateServiceCategoryBody }>,
    reply: FastifyReply,
  ) => {
    const category = await this.service.createCategory(request.businessId!, request.body);
    reply.status(201).send(successResponse(category, request.requestId, 'Category created'));
  };

  assignStaff = async (
    request: FastifyRequest<{ Params: { id: string }; Body: AssignStaffServicesBody }>,
    reply: FastifyReply,
  ) => {
    await this.service.assignStaff(request.businessId!, request.params.id, request.body.staffIds);
    reply.status(200).send(successResponse({ staffIds: request.body.staffIds }, request.requestId, 'Staff assignment updated'));
  };

  getAssignedStaff = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const staffIds = await this.service.getAssignedStaff(request.businessId!, request.params.id);
    reply.status(200).send(successResponse({ staffIds }, request.requestId));
  };
}
