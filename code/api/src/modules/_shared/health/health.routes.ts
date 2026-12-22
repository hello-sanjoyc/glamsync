import type { FastifyPluginAsync } from 'fastify';
import { checkDatabaseConnection } from '../../../config/database.js';
import { checkRedisConnection } from '../../../config/redis.js';

const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/live', async (_request, reply) => {
    reply.status(200).send({ status: 'ok' });
  });

  fastify.get('/ready', async (_request, reply) => {
    const [databaseOk, redisOk] = await Promise.all([
      checkDatabaseConnection(1500),
      checkRedisConnection(1500),
    ]);

    const ready = databaseOk && redisOk;
    reply.status(ready ? 200 : 503).send({
      status: ready ? 'ok' : 'degraded',
      dependencies: { database: databaseOk, redis: redisOk },
    });
  });

  fastify.get('/dependencies', async (_request, reply) => {
    const [databaseOk, redisOk] = await Promise.all([
      checkDatabaseConnection(1500),
      checkRedisConnection(1500),
    ]);

    reply.status(200).send({
      database: databaseOk ? 'connected' : 'unavailable',
      redis: redisOk ? 'connected' : 'unavailable',
    });
  });
};

export default healthRoutes;
