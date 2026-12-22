import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';

declare module 'fastify' {
  interface FastifyRequest {
    businessId?: string;
    permissions?: string[];
    membershipRole?: string;
  }
}

/**
 * Decorates the request with tenant/authorization fields populated by
 * src/middlewares/tenant-context.ts once a business context is resolved.
 */
const authorizationPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('onRequest', (request, _reply, done) => {
    request.businessId = undefined;
    request.permissions = undefined;
    request.membershipRole = undefined;
    done();
  });
};

export default fp(authorizationPlugin, { name: 'authorization' });
