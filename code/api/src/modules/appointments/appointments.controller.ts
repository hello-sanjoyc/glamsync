import type { FastifyRequest, FastifyReply } from 'fastify';
import { AppointmentsService } from './appointments.service.js';
import { successResponse, paginatedResponse } from '../../common/responses/envelope.js';
import { storeIdempotentResponse } from '../../middlewares/idempotency.js';
import type {
  CreateAppointmentBody,
  UpdateAppointmentBody,
  UpdateStatusBody,
  RescheduleAppointmentBody,
  CancelAppointmentBody,
  ListAppointmentsQuery,
} from './appointments.schema.js';

export class AppointmentsController {
  private readonly service = new AppointmentsService();

  create = async (request: FastifyRequest<{ Body: CreateAppointmentBody }>, reply: FastifyReply) => {
    const appointment = await this.service.create(request.businessId!, request.body, request.authUserId);
    const envelope = successResponse(appointment, request.requestId, 'Appointment created successfully');
    await storeIdempotentResponse(request, 201, envelope);
    reply.status(201).send(envelope);
  };

  get = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const details = await this.service.getFullDetails(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(details, request.requestId));
  };

  list = async (request: FastifyRequest<{ Querystring: ListAppointmentsQuery }>, reply: FastifyReply) => {
    const { rows, total, page, limit } = await this.service.list(request.businessId!, request.query);
    reply.status(200).send(paginatedResponse(rows, request.requestId, page, limit, total));
  };

  update = async (
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateAppointmentBody }>,
    reply: FastifyReply,
  ) => {
    const appointment = await this.service.update(request.businessId!, request.params.id, request.body);
    reply.status(200).send(successResponse(appointment, request.requestId, 'Appointment updated'));
  };

  updateStatus = async (
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateStatusBody }>,
    reply: FastifyReply,
  ) => {
    const appointment = await this.service.transitionStatus(
      request.businessId!,
      request.params.id,
      request.body.status,
      request.authUserId,
      request.body.reason,
    );
    reply.status(200).send(successResponse(appointment, request.requestId, `Appointment marked as ${request.body.status.replace('_', ' ')}`));
  };

  confirm = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const appointment = await this.service.transitionStatus(
      request.businessId!,
      request.params.id,
      'confirmed',
      request.authUserId,
    );
    reply.status(200).send(successResponse(appointment, request.requestId, 'Appointment confirmed'));
  };

  complete = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const appointment = await this.service.transitionStatus(
      request.businessId!,
      request.params.id,
      'completed',
      request.authUserId,
    );
    reply.status(200).send(successResponse(appointment, request.requestId, 'Appointment marked as completed'));
  };

  noShow = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const appointment = await this.service.transitionStatus(
      request.businessId!,
      request.params.id,
      'no_show',
      request.authUserId,
    );
    reply.status(200).send(successResponse(appointment, request.requestId, 'Appointment marked as no-show'));
  };

  cancel = async (
    request: FastifyRequest<{ Params: { id: string }; Body: CancelAppointmentBody }>,
    reply: FastifyReply,
  ) => {
    const appointment = await this.service.transitionStatus(
      request.businessId!,
      request.params.id,
      'cancelled',
      request.authUserId,
      request.body.reason,
    );
    reply.status(200).send(successResponse(appointment, request.requestId, 'Appointment cancelled'));
  };

  reschedule = async (
    request: FastifyRequest<{ Params: { id: string }; Body: RescheduleAppointmentBody }>,
    reply: FastifyReply,
  ) => {
    const appointment = await this.service.reschedule(
      request.businessId!,
      request.params.id,
      new Date(request.body.startAt),
      request.authUserId,
      request.body.reason,
    );
    reply.status(200).send(successResponse(appointment, request.requestId, 'Appointment rescheduled'));
  };

  history = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const details = await this.service.getFullDetails(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(details.history, request.requestId));
  };
}
