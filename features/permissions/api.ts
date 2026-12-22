import "server-only";

import { listAdminPermissions } from "@/lib/api/admin"; // pragma: allowlist secret
import type { AdminPermission, AuthUser } from "@/lib/api/types"; // pragma: allowlist secret
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import { query, type FeatureResult } from "@/lib/query";

export async function loadPermissionsListModel(
  actor: AuthUser,
): Promise<FeatureResult<AdminPermission[]>> { // pragma: allowlist secret
  if (!hasAdminSystem(actor)) return { kind: "forbidden" }; // pragma: allowlist secret

  const permissions = await query((token) => listAdminPermissions(token)); // pragma: allowlist secret
  if (!permissions.ok) {
    return { kind: "error", error: permissions.error };
  }

  return {
    kind: "ok",
    data: [...permissions.data].sort((a, b) => a.code.localeCompare(b.code)),
  };
}
