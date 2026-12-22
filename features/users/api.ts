import "server-only";
import type { UserRoleOption } from "@/features/users/forms/AssignUserRoleForm";
import type { AssignedRole } from "@/features/users/user-roles";
import type { AdminRole, AuthUser, Organization, TemporaryPasswordResult, UnlockUserLoginResult, UserSessionInfo, UserType } from "@/lib/api/types"; // pragma: allowlist secret
import type { FeatureResult, QueryResult } from "@/lib/query";
import { assignedRoles } from "@/features/users/user-roles";
import { listAdminRoles } from "@/lib/api/admin"; // pragma: allowlist secret
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { canManageUsers, canReadUsers, hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import { query, queryRecord } from "@/lib/query";
import { roleAssignedPermissions } from "@/lib/role-permissions";
import { cache } from "react";

export type CreateUserInput = {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  userType: UserType | string;
  phone?: string;
  middleName?: string;
  organizationId?: string;
  preferredLanguageId?: string;
};

export type UpdateUserInput = Partial<CreateUserInput>;

export function listUsers(token: string) {
  return listUsersCached(token);
}

/**
 * GET /users — OpenAPI: `page`, `limit`, `sortBy`, `sortOrder` only.
 * `search` / `status` / `userType` are not on the gateway and return 400.
 */
const USERS_LIST_PAGE_SIZE = 20;

const listUsersCached = cache(async (token: string) => {
  const rows: AuthUser[] = [];
  for (let page = 1; page <= 50; page += 1) {
    const result = await apiPage<AuthUser>("/users", {
      token,
      query: {
        page,
        limit: USERS_LIST_PAGE_SIZE,
        sortBy: "createdAt",
        sortOrder: "desc",
      },
    });
    rows.push(...result.data);
    if (!result.pageInfo.hasNextPage || result.data.length < USERS_LIST_PAGE_SIZE) {
      break;
    }
  }
  return rows;
});

export function listUsersPage(
  token: string,
  filters: {
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  } = {},
) {
  return apiPage<AuthUser>("/users", {
    token,
    query: {
      page: filters.page,
      limit: filters.pageSize,
      sortBy: filters.sortBy || "createdAt",
      sortOrder: filters.sortOrder || "desc",
    },
  });
}

export const getUser = cache(async function getUser(token: string, id: string) {
  return apiRequest<AuthUser>(`/users/${id}`, { token });
});

export function createUser(token: string, input: CreateUserInput) {
  return apiRequest<TemporaryPasswordResult>("/users", {
    method: "POST",
    token,
    body: input,
  });
}

/** Wave 10 — issues a new one-time temporaryPassword (shown once). */
export function resetUserPassword(token: string, id: string) {
  return apiRequest<TemporaryPasswordResult>(`/users/${id}/reset-password`, {
    method: "POST",
    token,
  });
}

export function updateUser(token: string, id: string, input: UpdateUserInput) {
  return apiRequest<AuthUser>(`/users/${id}`, {
    method: "PUT",
    token,
    body: input,
  });
}

export function deleteUser(token: string, id: string) {
  return apiRequest<unknown>(`/users/${id}`, { method: "DELETE", token });
}

export function assignUserRoles(
  token: string,
  id: string,
  input: { roleIds: string[]; organizationId?: string },
) {
  return apiRequest<AuthUser>(`/users/${id}/roles`, {
    method: "POST",
    token,
    body: input,
  });
}

export function removeUserRole(token: string, id: string, roleId: string) {
  return apiRequest<unknown>(`/users/${id}/roles/${roleId}`, {
    method: "DELETE",
    token,
  });
}

export function activateUser(token: string, id: string) {
  return apiRequest<AuthUser>(`/users/${id}/activate`, { method: "POST", token });
}

export function suspendUser(token: string, id: string) {
  return apiRequest<AuthUser>(`/users/${id}/suspend`, { method: "POST", token });
}

export function unlockUserLogin(token: string, id: string) {
  return apiRequest<UnlockUserLoginResult>(`/users/${id}/unlock-login`, {
    method: "POST",
    token,
  });
}

export function linkKeycloakUser(token: string, id: string) {
  return apiRequest<AuthUser>(`/users/${id}/keycloak-link`, {
    method: "POST",
    token,
  });
}

export const listUserSessions = cache(async function listUserSessions(
  token: string,
  id: string,
) {
  return apiListAll<UserSessionInfo>(`/users/${id}/sessions`, { token });
});

export function revokeUserSessions(token: string, id: string) {
  return apiRequest<unknown>(`/users/${id}/sessions`, {
    method: "DELETE",
    token,
  });
}

export type UserDetailModel = {
  profile: AuthUser;
  sessions: QueryResult<UserSessionInfo[]>;
  catalog: QueryResult<AdminRole[]> | null; // pragma: allowlist secret
  organizations: QueryResult<Organization[]> | null;
  roleRows: AssignedRole[];
  assignRoleOptions: UserRoleOption[];
  roleOptionsById: Map<string, UserRoleOption>;
  orgRows: Organization[];
  canManage: boolean;
  admin: boolean; // pragma: allowlist secret
};

function buildRoleOptionsFromCatalog(catalog: AdminRole[]): Map<string, UserRoleOption> { // pragma: allowlist secret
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
 * Role permission hints come from `GET /admin/roles` list rows (Wave 9 embeds). // pragma: allowlist secret
 */
export async function loadUserDetailModel(
  id: string,
  actor: AuthUser,
): Promise<FeatureResult<UserDetailModel>> {
  if (!canReadUsers(actor)) {
    return { kind: "forbidden" };
  }

  const canManage = canManageUsers(actor);
  const admin = hasAdminSystem(actor); // pragma: allowlist secret

  const user = await queryRecord((token) => getUser(token, id));
  if (!user.ok) {
    return { kind: "error", error: user.error };
  }

  const [sessions, catalog, organizations] = await Promise.all([
    query((token) => listUserSessions(token, id)),
    admin ? query((token) => listAdminRoles(token)) : Promise.resolve(null), // pragma: allowlist secret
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
      admin, // pragma: allowlist secret
    },
  };
}
