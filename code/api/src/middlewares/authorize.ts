import type { FastifyRequest, FastifyReply } from 'fastify';
import { AppError } from '../common/errors/app-error.js';
import { ERROR_CODES } from '../common/errors/error-codes.js';

/**
 * Builds a preHandler that requires the caller's resolved role to carry the
 * given permission code. Must run after requireTenantContext.
 */
export function requirePermission(permissionCode: string) {
  return async function authorize(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
    if (!request.permissions || !request.permissions.includes(permissionCode)) {
      throw AppError.forbidden(
        ERROR_CODES.FORBIDDEN,
        `You do not have permission to perform this action (${permissionCode})`,
      );
    }
  };
}

export function requireAnyPermission(permissionCodes: string[]) {
  return async function authorize(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
    const granted = request.permissions ?? [];
    const hasAny = permissionCodes.some((code) => granted.includes(code));
    if (!hasAny) {
      throw AppError.forbidden(ERROR_CODES.FORBIDDEN, 'You do not have permission to perform this action');
    }
  };
}
