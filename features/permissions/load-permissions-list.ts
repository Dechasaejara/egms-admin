import "server-only";

import { listAdminPermissions } from "@/lib/api/admin";
import type { AdminPermission, AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { query, type FeatureResult } from "@/lib/query";

export async function loadPermissionsListModel(
  actor: AuthUser,
): Promise<FeatureResult<AdminPermission[]>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const permissions = await query((token) => listAdminPermissions(token));
  if (!permissions.ok) {
    return { kind: "error", error: permissions.error };
  }

  return {
    kind: "ok",
    data: [...permissions.data].sort((a, b) => a.code.localeCompare(b.code)),
  };
}
