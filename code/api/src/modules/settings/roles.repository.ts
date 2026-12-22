import { and, eq, inArray, isNull } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import { roles, permissions, rolePermissions, type Role } from '../../db/schema/roles.js';

export class RolesRepository {
  constructor(private readonly db: Database) {}

  async findSystemRoleByCode(code: string): Promise<Role | undefined> {
    const [row] = await this.db
      .select()
      .from(roles)
      .where(and(eq(roles.code, code), isNull(roles.businessId)))
      .limit(1);
    return row;
  }

  async findById(id: string): Promise<Role | undefined> {
    const [row] = await this.db.select().from(roles).where(eq(roles.id, id)).limit(1);
    return row;
  }

  async getPermissionCodesForRole(roleId: string): Promise<string[]> {
    const rows = await this.db
      .select({ code: permissions.code })
      .from(rolePermissions)
      .innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId))
      .where(eq(rolePermissions.roleId, roleId));
    return rows.map((r) => r.code);
  }

  async getPermissionCodesForRoles(roleIds: string[]): Promise<string[]> {
    if (roleIds.length === 0) return [];
    const rows = await this.db
      .select({ code: permissions.code })
      .from(rolePermissions)
      .innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId))
      .where(inArray(rolePermissions.roleId, roleIds));
    return [...new Set(rows.map((r) => r.code))];
  }
}
