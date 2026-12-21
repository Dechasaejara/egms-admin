import "server-only";

import { listAdminPermissions, listAdminRoles } from "@/lib/api/admin";
import type { AdminPermission, AdminRole, AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { query, type FeatureResult, type QueryFailure } from "@/lib/query";

export type RolesListModel = {
  roles: AdminRole[];
  permissions: AdminPermission[] | null;
  permissionsError?: QueryFailure;
  canCreate: boolean;
};

export async function loadRolesListModel(
  actor: AuthUser,
): Promise<FeatureResult<RolesListModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const [roles, permissions] = await Promise.all([
    query((token) => listAdminRoles(token)),
    query((token) => listAdminPermissions(token)),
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
