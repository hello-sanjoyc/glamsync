import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { jsonSchemaTransform } from '@fastify/type-provider-zod';
import { swaggerOptions, swaggerUiOptions } from '../config/swagger.js';

const swaggerPlugin: FastifyPluginAsync = async (fastify) => {
  await fastify.register(swagger, { ...swaggerOptions, transform: jsonSchemaTransform });
  await fastify.register(swaggerUi, swaggerUiOptions);
};

export default fp(swaggerPlugin, { name: 'swagger' });
