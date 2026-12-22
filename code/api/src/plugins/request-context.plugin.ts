import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';
import { randomUUID } from 'node:crypto';
import { runWithRequestContext } from '../common/logging/request-context.js';

declare module 'fastify' {
  interface FastifyRequest {
    requestId: string;
  }
}

const requestContextPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('onRequest', (request, _reply, done) => {
    const headerRequestId = request.headers['x-request-id'];
    const requestId =
      typeof headerRequestId === 'string' && headerRequestId.length > 0
        ? headerRequestId
        : randomUUID();

    request.requestId = requestId;
    request.log = request.log.child({ requestId });

    runWithRequestContext({ requestId }, () => done());
  });

  fastify.addHook('onSend', (request, reply, payload, done) => {
    reply.header('x-request-id', request.requestId);
    done(null, payload);
  });
};

export default fp(requestContextPlugin, { name: 'request-context' });
