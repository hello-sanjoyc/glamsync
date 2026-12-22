import type { FastifyRequest, FastifyReply } from 'fastify';
import { PaymentsService } from './payments.service.js';
import { BusinessesRepository } from '../settings/businesses.repository.js';
import { db } from '../../db/client.js';
import { successResponse, paginatedResponse } from '../../common/responses/envelope.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import type { CreateManualPaymentBody, CreatePaymentOrderBody, ListPaymentsQuery } from './payments.schema.js';

const businessesRepo = new BusinessesRepository(db);

export class PaymentsController {
  private readonly service = new PaymentsService();

  private async getCurrency(businessId: string): Promise<string> {
    const business = await businessesRepo.findById(businessId);
    if (!business) throw AppError.notFound(ERROR_CODES.BUSINESS_NOT_FOUND, 'Business not found');
    return business.currency;
  }

  createManualPayment = async (request: FastifyRequest<{ Body: CreateManualPaymentBody }>, reply: FastifyReply) => {
    const currency = await this.getCurrency(request.businessId!);
    const payment = await this.service.createManualPayment(request.businessId!, request.body, currency);
    reply.status(201).send(successResponse(payment, request.requestId, 'Payment recorded'));
  };

  createPaymentOrder = async (request: FastifyRequest<{ Body: CreatePaymentOrderBody }>, reply: FastifyReply) => {
    const currency = await this.getCurrency(request.businessId!);
    const order = await this.service.createPaymentOrder(request.businessId!, request.body, currency);
    reply.status(201).send(successResponse(order, request.requestId, 'Payment order created'));
  };

  get = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const payment = await this.service.get(request.businessId!, request.params.id);
    reply.status(200).send(successResponse(payment, request.requestId));
  };

  list = async (request: FastifyRequest<{ Querystring: ListPaymentsQuery }>, reply: FastifyReply) => {
    const { rows, total, page, limit } = await this.service.list(request.businessId!, request.query);
    reply.status(200).send(paginatedResponse(rows, request.requestId, page, limit, total));
  };

  summary = async (request: FastifyRequest, reply: FastifyReply) => {
    const summary = await this.service.getSummary(request.businessId!);
    reply.status(200).send(successResponse(summary, request.requestId));
  };
}
