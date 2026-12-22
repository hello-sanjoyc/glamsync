import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import { buildCorsOriginValidator } from '../config/cors.js';

const securityPlugin: FastifyPluginAsync = async (fastify) => {
  await fastify.register(helmet, {
    global: true,
    contentSecurityPolicy: false,
  });

  await fastify.register(cors, {
    origin: buildCorsOriginValidator(),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-business-id', 'x-request-id', 'Idempotency-Key'],
  });
};

export default fp(securityPlugin, { name: 'security' });
