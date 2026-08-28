import "server-only";
import { apiRequest } from "@/lib/api/client";
import type { AuthTokens, AuthUser, LoginResult } from "@/lib/api/types";

export type LoginInput = {
  identifier: string;
  password: string;
  deviceId?: string;
  deviceName?: string;
};

export type RegisterInput = {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  phone?: string;
  organizationId?: string;
};

export function login(input: LoginInput) {
  return apiRequest<LoginResult>("/auth/login", { method: "POST", body: input });
}

export function loginWithMfa(input: { mfaToken: string; code: string }) {
  return apiRequest<LoginResult>("/auth/login/mfa", {
    method: "POST",
    body: input,
  });
}

export function register(input: RegisterInput) {
  return apiRequest<AuthUser>("/auth/register", {
    method: "POST",
    body: input,
  });
}

export function refreshTokens(refreshToken: string) {
  return apiRequest<{ tokens?: AuthTokens } & Partial<AuthTokens>>(
    "/auth/refresh",
    { method: "POST", body: { refreshToken } },
  );
}

export function getProfile(token: string) {
  return apiRequest<AuthUser>("/auth/me", { method: "POST", token });
}

export function logout(token: string) {
  return apiRequest<unknown>("/auth/logout", { method: "POST", token });
}

export function changePassword(
  token: string,
  input: { currentPassword: string; newPassword: string },
) {
  return apiRequest<unknown>("/auth/change-password", {
    method: "POST",
    token,
    body: input,
  });
}
