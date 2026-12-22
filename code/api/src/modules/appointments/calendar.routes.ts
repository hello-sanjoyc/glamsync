import type { FastifyPluginAsync } from 'fastify';
import { CalendarService } from './calendar.service.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import { successResponse } from '../../common/responses/envelope.js';
import {
  calendarDayQuerySchema,
  calendarWeekQuerySchema,
  calendarMonthQuerySchema,
  createBlockedSlotSchema,
  type CalendarDayQuery,
  type CalendarWeekQuery,
  type CalendarMonthQuery,
  type CreateBlockedSlotBody,
} from './calendar.schema.js';

const service = new CalendarService();

function addDays(dateOnly: string, days: number): string {
  const [year, month, day] = dateOnly.split('-').map(Number);
  const date = new Date(Date.UTC(year!, month! - 1, day!));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function monthRange(yearMonth: string): { start: string; end: string } {
  const [year, month] = yearMonth.split('-').map(Number);
  const start = `${yearMonth}-01`;
  const lastDay = new Date(Date.UTC(year!, month!, 0)).getUTCDate();
  const end = `${yearMonth}-${String(lastDay).padStart(2, '0')}`;
  return { start, end };
}

const calendarRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: CalendarDayQuery }>(
    '/calendar/day',
    { schema: { querystring: calendarDayQuerySchema }, preHandler: authenticatedTenant() },
    async (request, reply) => {
      const result = await service.getRange(request.businessId!, request.query.date, request.query.date, request.query.staffId);
      reply.status(200).send(successResponse(result, request.requestId));
    },
  );

  fastify.get<{ Querystring: CalendarWeekQuery }>(
    '/calendar/week',
    { schema: { querystring: calendarWeekQuerySchema }, preHandler: authenticatedTenant() },
    async (request, reply) => {
      const weekEnd = addDays(request.query.weekStart, 6);
      const result = await service.getRange(request.businessId!, request.query.weekStart, weekEnd, request.query.staffId);
      reply.status(200).send(successResponse(result, request.requestId));
    },
  );

  fastify.get<{ Querystring: CalendarMonthQuery }>(
    '/calendar/month',
    { schema: { querystring: calendarMonthQuerySchema }, preHandler: authenticatedTenant() },
    async (request, reply) => {
      const { start, end } = monthRange(request.query.month);
      const result = await service.getRange(request.businessId!, start, end, request.query.staffId);
      reply.status(200).send(successResponse(result, request.requestId));
    },
  );

  fastify.get(
    '/calendar/blocked-slots',
    { preHandler: authenticatedTenant() },
    async (request, reply) => {
      const rows = await service.listBlockedSlots(request.businessId!);
      reply.status(200).send(successResponse(rows, request.requestId));
    },
  );

  fastify.post<{ Body: CreateBlockedSlotBody }>(
    '/calendar/blocked-slots',
    { schema: { body: createBlockedSlotSchema }, preHandler: authenticatedTenant('appointments.manage') },
    async (request, reply) => {
      const row = await service.createBlockedSlot(
        request.businessId!,
        {
          staffId: request.body.staffId,
          startsAt: new Date(request.body.startsAt),
          endsAt: new Date(request.body.endsAt),
          reason: request.body.reason,
        },
        request.authUserId,
      );
      reply.status(201).send(successResponse(row, request.requestId, 'Blocked slot added'));
    },
  );

  fastify.delete<{ Params: { id: string } }>(
    '/calendar/blocked-slots/:id',
    { preHandler: authenticatedTenant('appointments.manage') },
    async (request, reply) => {
      await service.removeBlockedSlot(request.businessId!, request.params.id);
      reply.status(204).send();
    },
  );
};

export default calendarRoutes;
