import "server-only";
import { apiRequest, ApiError } from "@/lib/api/client";
import type { AuthUser, LoginResult } from "@/lib/api/types";
import type { AuthProviderKind } from "@/lib/auth-cookies";
import { isSignInCheckConflict } from "@/lib/auth/sign-in-check-conflict";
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
const LOGIN_PROFILE_TIMEOUT_MS = 3_500;
const LOGIN_PROFILE_RETRY_MS = 250;
const LOGIN_PROFILE_ATTEMPTS = 1;
const LOGIN_AUTH_ME_MAX_ATTEMPTS = 2;
/** Login-only — shorter than session retries; multi-portal conflict still gets a few tries. */
const LOGIN_SIGN_IN_CONFLICT_RETRY_MS = [0, 400, 900] as const;
/** Backoff when two requests claim the same Keycloak user (503 SIGN_IN_CHECK_CONFLICTED). */
export const SIGN_IN_CONFLICT_RETRY_MS = [0, 400, 900, 1_800, 2_800] as const;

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

const PROFILE_TIMEOUT_MS = 8_000;

/** Profile load — GET /auth/me (auth.md); fall back to POST if the gateway only mounts POST (FRONTEND_AUTH.md). */
export async function getProfile(token: string) {
  return getProfileOnce(token, { timeoutMs: PROFILE_TIMEOUT_MS });
}

export async function getProfileOnce(
  token: string,
  options: { timeoutMs?: number; maxAttempts?: number } = {},
) {
  const requestOpts = {
    token,
    timeoutMs: options.timeoutMs,
    maxAttempts: options.maxAttempts,
  };
  try {
    return await apiRequest<AuthUser>("/auth/me", {
      method: "GET",
      ...requestOpts,
    });
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.status === 405)
    ) {
      return apiRequest<AuthUser>("/auth/me", {
        method: "POST",
        ...requestOpts,
      });
    }
    throw error;
  }
}

function shouldRetryProfile(error: unknown) {
  if (!(error instanceof ApiError)) return false;
  if (isSignInCheckConflict(error)) return true;
  if (error.isRateLimited) return true;
  if (error.isGatewayUnreachable) return false;
  if (error.status >= 500) return true;
  return false;
}

async function profileWithConflictBackoff(
  token: string,
  load: () => Promise<AuthUser>,
  options: {
    quickAttempts?: number;
    quickDelayMs?: number;
    timeoutMs?: number;
    conflictRetryMs?: readonly number[];
    maxAttempts?: number;
  } = {},
): Promise<AuthUser> {
  const quickAttempts = options.quickAttempts ?? 1;
  const quickDelayMs = options.quickDelayMs ?? 0;
  const timeoutMs = options.timeoutMs ?? PROFILE_TIMEOUT_MS;
  const conflictRetryMs = options.conflictRetryMs ?? SIGN_IN_CONFLICT_RETRY_MS;
  const maxAttempts = options.maxAttempts;

  let lastError: unknown;
  let conflictSeen = false;

  for (let attempt = 0; attempt < quickAttempts; attempt += 1) {
    if (attempt > 0 && quickDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, quickDelayMs));
    }
    try {
      return await load();
    } catch (error) {
      lastError = error;
      if (error instanceof ApiError && isSignInCheckConflict(error)) conflictSeen = true;
      if (shouldRetryProfile(error)) continue;
      throw error;
    }
  }

  if (conflictSeen || (lastError && shouldRetryProfile(lastError))) {
    for (const delayMs of conflictRetryMs) {
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
      try {
        return await getProfileOnce(token, { timeoutMs, maxAttempts });
      } catch (error) {
        lastError = error;
        if (error instanceof ApiError && isSignInCheckConflict(error)) conflictSeen = true;
        if (shouldRetryProfile(error)) continue;
        throw error;
      }
    }
  }

  throw lastError;
}

/** Login and OIDC callback: short timeout + conflict backoff (FRONTEND_AUTH.md — POST/GET /auth/me). */
export async function getProfileForLogin(token: string): Promise<AuthUser> {
  const loginOpts = {
    timeoutMs: LOGIN_PROFILE_TIMEOUT_MS,
    maxAttempts: LOGIN_AUTH_ME_MAX_ATTEMPTS,
  };
  return profileWithConflictBackoff(
    token,
    async () => getProfileOnce(token, loginOpts),
    {
      quickAttempts: LOGIN_PROFILE_ATTEMPTS,
      quickDelayMs: LOGIN_PROFILE_RETRY_MS,
      timeoutMs: LOGIN_PROFILE_TIMEOUT_MS,
      conflictRetryMs: LOGIN_SIGN_IN_CONFLICT_RETRY_MS,
      maxAttempts: LOGIN_AUTH_ME_MAX_ATTEMPTS,
    },
  );
}

export async function getProfileWithRetry(token: string): Promise<AuthUser> {
  let lastError: unknown;
  let conflictSeen = false;
  for (const delayMs of PROFILE_RETRY_MS) {
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    try {
      return await getProfileOnce(token, { timeoutMs: PROFILE_TIMEOUT_MS });
    } catch (error) {
      lastError = error;
      if (error instanceof ApiError && isSignInCheckConflict(error)) conflictSeen = true;
      if (shouldRetryProfile(error)) continue;
      throw error;
    }
  }
  if (conflictSeen) {
    for (const delayMs of SIGN_IN_CONFLICT_RETRY_MS) {
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
      try {
        return await getProfileOnce(token, { timeoutMs: PROFILE_TIMEOUT_MS });
      } catch (error) {
        lastError = error;
        if (shouldRetryProfile(error)) continue;
        throw error;
      }
    }
  }
  if (lastError instanceof ApiError && lastError.isRateLimited) {
    throw lastError;
  }
  throw lastError;
}

const LOGOUT_TIMEOUT_MS = 2_500;

export function logout(token: string) {
  return apiRequest<unknown>("/auth/logout", {
    method: "POST",
    token,
    timeoutMs: LOGOUT_TIMEOUT_MS,
    maxAttempts: 1,
  });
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

export type PatchProfileInput = {
  phone?: string;
  middleName?: string;
  preferredLanguageId?: string;
};

/** Signed-in profile fields (FRONTEND_AUTH.md — not sent to the identity provider). */
export function patchProfile(token: string, input: PatchProfileInput) {
  return apiRequest<AuthUser>("/auth/me", {
    method: "PATCH",
    token,
    body: input,
  });
}
