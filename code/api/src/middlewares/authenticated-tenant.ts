import { authenticate } from './authenticate.js';
import { requireTenantContext } from './tenant-context.js';
import { requirePermission } from './authorize.js';

/**
 * Standard preHandler chain for business-scoped authenticated routes:
 * verify the access token, resolve + verify tenant membership, then
 * optionally require a specific permission code.
 */
export function authenticatedTenant(permissionCode?: string) {
  const chain = [authenticate, requireTenantContext];
  if (permissionCode) {
    chain.push(requirePermission(permissionCode));
  }
  return chain;
}
