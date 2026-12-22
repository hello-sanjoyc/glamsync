import type { FastifyRequest, FastifyReply } from 'fastify';
import { StaffService } from './staff.service.js';
import { successResponse } from '../../common/responses/envelope.js';
import type {
  CreateStaffBody,
  UpdateStaffBody,
  SetWorkingHoursBody,
  SetBreaksBody,
  CreateTimeOffBody,
} from './staff.schema.js';

export class StaffController {
  private readonly service = new StaffService();

  create = async (request: FastifyRequest<{ Body: CreateStaffBody }>, reply: FastifyReply) => {
    const row = await this.service.create(request.businessId!, request.body);
    reply.status(201).send(successResponse(row, request.requestId, 'Staff member added'));
  };

  list = async (request: FastifyRequest, reply: FastifyReply) => {
    const rows = await this.service.list(request.businessId!);
    reply.status(200).send(successResponse(rows, request.requestId));
  };

  get = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const row = await this.service.get(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(row, request.requestId));
  };

  update = async (
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateStaffBody }>,
    reply: FastifyReply,
  ) => {
    const row = await this.service.update(request.businessId!, request.params.id, request.body);
    reply.status(200).send(successResponse(row, request.requestId, 'Staff member updated'));
  };

  remove = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    await this.service.remove(request.businessId!, request.params.id);
    reply.status(204).send();
  };

  getWorkingHours = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const rows = await this.service.getWorkingHours(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(rows, request.requestId));
  };

  setWorkingHours = async (
    request: FastifyRequest<{ Params: { id: string }; Body: SetWorkingHoursBody }>,
    reply: FastifyReply,
  ) => {
    const rows = await this.service.setWorkingHours(request.businessId!, request.params.id, request.body);
    reply.status(200).send(successResponse(rows, request.requestId, 'Working hours updated'));
  };

  getBreaks = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const rows = await this.service.getBreaks(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(rows, request.requestId));
  };

  setBreaks = async (
    request: FastifyRequest<{ Params: { id: string }; Body: SetBreaksBody }>,
    reply: FastifyReply,
  ) => {
    const rows = await this.service.setBreaks(request.businessId!, request.params.id, request.body);
    reply.status(200).send(successResponse(rows, request.requestId, 'Breaks updated'));
  };

  listTimeOff = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const rows = await this.service.listTimeOff(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(rows, request.requestId));
  };

  createTimeOff = async (
    request: FastifyRequest<{ Params: { id: string }; Body: CreateTimeOffBody }>,
    reply: FastifyReply,
  ) => {
    const row = await this.service.createTimeOff(request.businessId!, request.params.id, request.body);
    reply.status(201).send(successResponse(row, request.requestId, 'Time off scheduled'));
  };

  removeTimeOff = async (
    request: FastifyRequest<{ Params: { id: string; timeOffId: string } }>,
    reply: FastifyReply,
  ) => {
    await this.service.removeTimeOff(request.businessId!, request.params.id, request.params.timeOffId);
    reply.status(204).send();
  };
}
