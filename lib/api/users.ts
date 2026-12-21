import "server-only";
import { cache } from "react";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import type {
  AuthUser,
  TemporaryPasswordResult,
  UnlockUserLoginResult,
  UserSessionInfo,
  UserType,
} from "@/lib/api/types";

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
