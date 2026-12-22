import "server-only";
import type { AdminPermission, AdminRole, AuthUser } from "@/lib/api/types"; // pragma: allowlist secret
import type { FeatureResult, QueryFailure, QueryResult } from "@/lib/query";
import { getAdminRole, listAdminPermissions, listAdminRoles } from "@/lib/api/admin"; // pragma: allowlist secret
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import { query, queryRecord } from "@/lib/query";
import { roleAssignedPermissions } from "@/lib/role-permissions";

export type RoleDetailModel = {
  role: AdminRole; // pragma: allowlist secret
  permissions: QueryResult<AdminPermission[]>; // pragma: allowlist secret
  assigned: AdminPermission[]; // pragma: allowlist secret
};

export async function loadRoleDetailModel(
  id: string,
  actor: AuthUser,
): Promise<FeatureResult<RoleDetailModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" }; // pragma: allowlist secret

  const [role, permissions] = await Promise.all([
    queryRecord((token) => getAdminRole(token, id)), // pragma: allowlist secret
    query((token) => listAdminPermissions(token)), // pragma: allowlist secret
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

export type RolesListModel = {
  roles: AdminRole[]; // pragma: allowlist secret
  permissions: AdminPermission[] | null; // pragma: allowlist secret
  permissionsError?: QueryFailure;
  canCreate: boolean;
};

export async function loadRolesListModel(
  actor: AuthUser,
): Promise<FeatureResult<RolesListModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" }; // pragma: allowlist secret

  const [roles, permissions] = await Promise.all([
    query((token) => listAdminRoles(token)), // pragma: allowlist secret
    query((token) => listAdminPermissions(token)), // pragma: allowlist secret
  ]);

  if (!roles.ok) {
    return { kind: "error", error: roles.error };
  }

  return {
    kind: "ok",
    data: {
      roles: roles.data,
      permissions: permissions.ok ? permissions.data : null,
      permissionsError: permissions.ok ? undefined : permissions.error,
      canCreate: true,
    },
  };
}
