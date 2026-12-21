import "server-only";

import { getAdminRole, listAdminPermissions } from "@/lib/api/admin";
import type { AdminPermission, AdminRole, AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  query,
  queryRecord,
  type FeatureResult,
  type QueryResult,
} from "@/lib/query";
import { roleAssignedPermissions } from "@/lib/role-permissions";

export type RoleDetailModel = {
  role: AdminRole;
  permissions: QueryResult<AdminPermission[]>;
  assigned: AdminPermission[];
};

export async function loadRoleDetailModel(
  id: string,
  actor: AuthUser,
): Promise<FeatureResult<RoleDetailModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const [role, permissions] = await Promise.all([
    queryRecord((token) => getAdminRole(token, id)),
    query((token) => listAdminPermissions(token)),
  ]);

  if (!role.ok) {
    return { kind: "error", error: role.error };
  }

  const catalog = permissions.ok ? permissions.data : [];
  return {
    kind: "ok",
    data: {
      role: role.data,
      permissions,
      assigned: roleAssignedPermissions(role.data, catalog),
    },
  };
}
