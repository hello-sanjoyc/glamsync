import type { FastifyRequest, FastifyReply } from 'fastify';
import { db } from '../db/client.js';
import { MembershipsRepository } from '../modules/settings/memberships.repository.js';
import { RolesRepository } from '../modules/settings/roles.repository.js';
import { AppError } from '../common/errors/app-error.js';
import { ERROR_CODES } from '../common/errors/error-codes.js';
import { setBusinessContext } from '../common/logging/request-context.js';

const membershipsRepo = new MembershipsRepository(db);
const rolesRepo = new RolesRepository(db);

const BUSINESS_ID_HEADER = 'x-business-id';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Resolves the tenant (business) context for the current request from the
 * x-business-id header and verifies the authenticated user has an active
 * membership on that business. Never trusts a business ID supplied by the
 * client without verifying membership against the database on every request.
 */
export async function requireTenantContext(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
  if (!request.authUserId) {
    throw AppError.unauthorized(ERROR_CODES.UNAUTHORIZED, 'Authentication required');
  }

  const header = request.headers[BUSINESS_ID_HEADER];
  const businessId = Array.isArray(header) ? header[0] : header;

  if (!businessId || !UUID_RE.test(businessId)) {
    throw AppError.badRequest(
      ERROR_CODES.BUSINESS_CONTEXT_REQUIRED,
      `A valid ${BUSINESS_ID_HEADER} header is required for this request`,
    );
  }

  const membership = await membershipsRepo.findActiveWithRole(businessId, request.authUserId);
  if (!membership) {
    throw AppError.forbidden(
      ERROR_CODES.BUSINESS_ACCESS_DENIED,
      'You do not have access to this business',
    );
  }

  const permissionCodes = await rolesRepo.getPermissionCodesForRole(membership.roleId);

  request.businessId = businessId;
  request.permissions = permissionCodes;
  request.membershipRole = membership.roleCode;
  setBusinessContext(businessId);
}
