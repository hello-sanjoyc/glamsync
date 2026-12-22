import fp from 'fastify-plugin';
import type { FastifyPluginAsync, FastifyError } from 'fastify';
import { ZodError } from 'zod';
import { AppError } from '../common/errors/app-error.js';
import { ERROR_CODES } from '../common/errors/error-codes.js';
import { errorResponse } from '../common/responses/envelope.js';

const errorHandlerPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.setErrorHandler((error: FastifyError | AppError | ZodError, request, reply) => {
    const requestId = request.requestId ?? 'unknown';

    if (error instanceof AppError) {
      if (error.statusCode >= 500) {
        request.log.error({ err: error, code: error.code }, 'Request failed with server error');
      } else {
        request.log.warn({ err: error, code: error.code }, 'Request failed with client error');
      }
      reply
        .status(error.statusCode)
        .send(errorResponse(error.code, error.message, requestId, error.details));
      return;
    }

    if (error instanceof ZodError) {
      const details = error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      reply
        .status(400)
        .send(errorResponse(ERROR_CODES.VALIDATION_ERROR, 'Validation failed', requestId, details));
      return;
    }

    if (error.validation) {
      const details = (error.validation as Array<{ instancePath?: string; message?: string }>).map(
        (issue) => ({
          field: issue.instancePath?.replace(/^\//, '') ?? undefined,
          message: issue.message ?? 'Invalid value',
        }),
      );
      reply
        .status(400)
        .send(errorResponse(ERROR_CODES.VALIDATION_ERROR, 'Validation failed', requestId, details));
      return;
    }

    if (error.statusCode === 429) {
      reply
        .status(429)
        .send(errorResponse(ERROR_CODES.RATE_LIMITED, 'Too many requests', requestId));
      return;
    }

    request.log.error({ err: error }, 'Unhandled error');
    reply
      .status(500)
      .send(errorResponse(ERROR_CODES.INTERNAL_ERROR, 'An unexpected error occurred', requestId));
  });

  fastify.setNotFoundHandler((request, reply) => {
    reply
      .status(404)
      .send(errorResponse(ERROR_CODES.NOT_FOUND, 'Route not found', request.requestId ?? 'unknown'));
  });
};

export default fp(errorHandlerPlugin, { name: 'error-handler' });
