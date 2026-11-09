import "server-only";
import { apiRequest, ApiError } from "@/lib/api/client";
import type { AuthUser, LoginResult } from "@/lib/api/types";
import type { AuthProviderKind } from "@/lib/auth-cookies";
import { attemptTokenRefresh } from "@/lib/auth-refresh";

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

const PROFILE_RETRY_MS = [0, 800, 2000, 4000] as const;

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

export async function refreshTokens(
  refreshToken: string,
  provider?: AuthProviderKind,
) {
  const result = await attemptTokenRefresh(refreshToken, { provider });
  if (!result.ok) {
    const code = result.reason === "invalid" ? "REFRESH_FAILED" : "REFRESH_TRANSIENT";
    throw new ApiError(
      result.reason === "invalid" ? 401 : 503,
      code,
      "Unable to refresh session.",
    );
  }
  return result.tokens;
}

/** Profile load — GET /auth/me (auth.md); fall back to POST if the gateway only mounts POST (FRONTEND_AUTH.md). */
export async function getProfile(token: string) {
  try {
    return await apiRequest<AuthUser>("/auth/me", { method: "GET", token });
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.status === 405)
    ) {
      return apiRequest<AuthUser>("/auth/me", { method: "POST", token });
    }
    throw error;
  }
}

export async function getProfileWithRetry(token: string): Promise<AuthUser> {
  let lastError: unknown;
  for (const delayMs of PROFILE_RETRY_MS) {
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    try {
      return await getProfile(token);
    } catch (error) {
      lastError = error;
      if (error instanceof ApiError && error.isRateLimited) {
        throw error;
      }
      if (error instanceof ApiError && error.status >= 500 && error.status < 600) {
        continue;
      }
      throw error;
    }
  }
  throw lastError;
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
