import "server-only";
import { cache } from "react";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import type {
  AuthUser,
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

const NO_USER_FILTERS: {
  search?: string;
  status?: string;
  userType?: string;
} = {};

export function listUsers(
  token: string,
  filters: {
    search?: string;
    status?: string;
    userType?: string;
  } = NO_USER_FILTERS,
) {
  return listUsersCached(
    token,
    filters.search ?? "",
    filters.status ?? "",
    filters.userType ?? "",
  );
}

/** Wave 9 — GET /users accepts `page` + `limit` (not `pageSize`). */
const USERS_LIST_PAGE_SIZE = 20;

const listUsersCached = cache(
  async (token: string, search: string, status: string, userType: string) => {
    const rows: AuthUser[] = [];
    for (let page = 1; page <= 50; page += 1) {
      const result = await apiPage<AuthUser>("/users", {
        token,
        query: {
          search: search || undefined,
          status: status || undefined,
          userType: userType || undefined,
          page,
          limit: USERS_LIST_PAGE_SIZE,
        },
      });
      rows.push(...result.data);
      if (!result.pageInfo.hasNextPage || result.data.length < USERS_LIST_PAGE_SIZE) {
        break;
      }
    }
    return rows;
  },
);

export function listUsersPage(
  token: string,
  filters: {
    search?: string;
    status?: string;
    userType?: string;
    page?: number;
    pageSize?: number;
  } = {},
) {
  return apiPage<AuthUser>("/users", {
    token,
    query: {
      search: filters.search || undefined,
      status: filters.status || undefined,
      userType: filters.userType || undefined,
      page: filters.page,
      limit: filters.pageSize,
    },
  });
}

export const getUser = cache(async function getUser(token: string, id: string) {
  return apiRequest<AuthUser>(`/users/${id}`, { token });
});

export function createUser(token: string, input: CreateUserInput) {
  return apiRequest<AuthUser>("/users", { method: "POST", token, body: input });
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

export function listUserSessions(token: string, id: string) {
  return apiListAll<UserSessionInfo>(`/users/${id}/sessions`, { token });
}

export function revokeUserSessions(token: string, id: string) {
  return apiRequest<unknown>(`/users/${id}/sessions`, {
    method: "DELETE",
    token,
  });
}
