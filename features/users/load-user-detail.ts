import "server-only";

import { listAdminRoles } from "@/lib/api/admin";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import type { AdminRole, AuthUser, Organization, UserSessionInfo } from "@/lib/api/types";
import { getUser, listUserSessions } from "@/features/users/api";
import {
  canManageUsers,
  canReadUsers,
  hasAdminSystem,
} from "@/lib/auth/permissions";
import type { UserRoleOption } from "@/features/users/forms/AssignUserRoleForm";
import {
  query,
  queryRecord,
  type FeatureResult,
  type QueryResult,
} from "@/lib/query";
import { roleAssignedPermissions } from "@/lib/role-permissions";
import { assignedRoles, type AssignedRole } from "@/features/users/user-roles";

export type UserDetailModel = {
  profile: AuthUser;
  sessions: QueryResult<UserSessionInfo[]>;
  catalog: QueryResult<AdminRole[]> | null;
  organizations: QueryResult<Organization[]> | null;
  roleRows: AssignedRole[];
  assignRoleOptions: UserRoleOption[];
  roleOptionsById: Map<string, UserRoleOption>;
  orgRows: Organization[];
  canManage: boolean;
  admin: boolean;
};

function buildRoleOptionsFromCatalog(catalog: AdminRole[]): Map<string, UserRoleOption> {
  const options = new Map<string, UserRoleOption>();
  for (const role of catalog) {
    if (String(role.status ?? "ACTIVE").toUpperCase() === "INACTIVE") continue;
    options.set(role.id, {
      id: role.id,
      code: role.code,
      name: role.name,
      isOrganizational: role.isOrganizational,
      permissions: roleAssignedPermissions(role),
    });
  }
  return options;
}

/**
 * User detail payload — parallel EGMS reads, no per-role N+1.
 * Role permission hints come from `GET /admin/roles` list rows (Wave 9 embeds).
 */
export async function loadUserDetailModel(
  id: string,
  actor: AuthUser,
): Promise<FeatureResult<UserDetailModel>> {
  if (!canReadUsers(actor)) {
    return { kind: "forbidden" };
  }

  const canManage = canManageUsers(actor);
  const admin = hasAdminSystem(actor);

  const user = await queryRecord((token) => getUser(token, id));
  if (!user.ok) {
    return { kind: "error", error: user.error };
  }

  const [sessions, catalog, organizations] = await Promise.all([
    query((token) => listUserSessions(token, id)),
    admin ? query((token) => listAdminRoles(token)) : Promise.resolve(null),
    canManage
      ? query((token) => listOrganizationsForScopePicker(token))
      : Promise.resolve(null),
  ]);

  const catalogRoles = catalog?.ok ? catalog.data : [];
  const roleOptionsById = buildRoleOptionsFromCatalog(catalogRoles);
  const roleRows = assignedRoles(user.data, catalogRoles);
  const assignedIdSet = new Set(roleRows.map((role) => role.id));
  const assignedCodeSet = new Set(roleRows.map((role) => role.code));
  const assignRoleOptions = [...roleOptionsById.values()].filter(
    (role) => !assignedIdSet.has(role.id) && !assignedCodeSet.has(role.code),
  );

  for (const role of roleRows) {
    if (!roleOptionsById.has(role.id)) {
      roleOptionsById.set(role.id, {
        id: role.id,
        code: role.code,
        name: role.name,
        permissions: [],
      });
    }
  }

  return {
    kind: "ok",
    data: {
      profile: user.data,
      sessions,
      catalog,
      organizations,
      roleRows,
      assignRoleOptions,
      roleOptionsById,
      orgRows: organizations?.ok ? organizations.data : [],
      canManage,
      admin,
    },
  };
}
