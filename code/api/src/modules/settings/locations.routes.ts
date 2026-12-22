import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { countries } from '../../db/schema/countries.js';
import { states } from '../../db/schema/states.js';
import { eq, asc } from 'drizzle-orm';
import { successResponse } from '../../common/responses/envelope.js';

const locationsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/locations/countries', async (request, reply) => {
    const rows = await db.select().from(countries).orderBy(asc(countries.name));
    return reply.send(successResponse(rows, request.requestId));
  });

  fastify.get<{ Params: { countryId: string } }>(
    '/locations/countries/:countryId/states',
    async (request, reply) => {
      const rows = await db
        .select()
        .from(states)
        .where(eq(states.countryId, request.params.countryId))
        .orderBy(asc(states.name));
      return reply.send(successResponse(rows, request.requestId));
    },
  );
};

export default locationsRoutes;
