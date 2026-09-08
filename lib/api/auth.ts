import "server-only";
import { apiRequest, ApiError } from "@/lib/api/client";
import type { AuthUser, LoginResult } from "@/lib/api/types";
import { fetchRefreshedTokens } from "@/lib/auth-refresh";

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

export async function refreshTokens(refreshToken: string) {
  const tokens = await fetchRefreshedTokens(refreshToken);
  if (!tokens) {
    throw new ApiError(401, "REFRESH_FAILED", "Unable to refresh session.");
  }
  return tokens;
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
