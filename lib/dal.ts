import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { getProfileWithRetry } from "@/lib/api/auth";
import { getCachedUserProfile } from "@/lib/auth/session-profile";
import { ApiError } from "@/lib/api/client";
import type { AuthUser } from "@/lib/api/types";
import { canAccessAdminPortal, hasAdminSystem } from "@/lib/auth/permissions";
import { isAccessTokenExpired, isAccessTokenUsable } from "@/lib/auth-refresh";
import { refreshSessionTokens } from "@/lib/auth/refresh-coordinator";
import { normalizeTokens } from "@/lib/auth-tokens";
import { resolveRefreshProvider } from "@/lib/auth/token-kind";
import { ACCESS_REFRESH_LEEWAY_SECONDS } from "@/lib/auth-cookies";
import {
  clearSession,
  getAccessToken,
  getAuthProvider,
  getRefreshToken,
  storeTokens,
} from "@/lib/session";

export type Session = {
  token: string;
  user: AuthUser;
};

export type AccessOptions = {
  persist?: boolean;
};

const ensureFreshAccessToken = cache(async (): Promise<string | null> => {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;
  const accessToken = await getAccessToken();
  const provider = resolveRefreshProvider(await getAuthProvider(), accessToken);
  const refreshed = await refreshSessionTokens(refreshToken, { provider });
  if (refreshed.ok) {
    const tokens = normalizeTokens(refreshed.tokens);
    if (!tokens) return null;
    await storeTokens(tokens, provider);
    return tokens.accessToken;
  }
  const existing = await getAccessToken();
  if (existing && isAccessTokenUsable(existing)) return existing;
  return null;
});

async function resolveAccessToken(): Promise<string | undefined> {
  const existing = await getAccessToken();
  if (!existing) return (await ensureFreshAccessToken()) ?? undefined;
  if (!isAccessTokenExpired(existing, ACCESS_REFRESH_LEEWAY_SECONDS)) return existing;
  /** Proxy may have just failed refresh while access is still valid — avoid a second refresh (rotation races). */
  if (isAccessTokenUsable(existing, 30)) return existing;
  return (await ensureFreshAccessToken()) ?? undefined;
}

async function refreshAndStoreAccessToken(): Promise<string | undefined> {
  return (await ensureFreshAccessToken()) ?? undefined;
}

export async function withAccessToken<T>(
  fn: (token: string) => Promise<T>,
  options: AccessOptions = {},
): Promise<T> {
  void options.persist;
  let token = await resolveAccessToken();
  if (!token) redirect("/login");

  try {
    return await fn(token);
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) {
      token = await refreshAndStoreAccessToken();
      if (!token) {
        redirect("/login");
      }
      return await fn(token);
    }
    throw error;
  }
}

export const getSession = cache(async (): Promise<Session | null> => {
  let token = await resolveAccessToken();
  if (!token) return null;

  try {
    let user: AuthUser | null = null;
    try {
      user = await getCachedUserProfile(token);
    } catch (profileError) {
      if (profileError instanceof ApiError && profileError.isGatewayError) {
        throw profileError;
      }
      user = await getProfileWithRetry(token);
    }
    return user ? { token, user } : null;
  } catch (error) {
    if (error instanceof ApiError && (error.isGatewayError || error.status >= 500)) {
      throw error;
    }
    if (error instanceof ApiError && error.isRateLimited) {
      try {
        const user = await getProfileWithRetry(token);
        return user ? { token, user } : null;
      } catch {
        return null;
      }
    }
    if (!(error instanceof ApiError && error.isUnauthorized)) throw error;
    token = await refreshAndStoreAccessToken();
    if (!token) return null;
    try {
      const user = await getProfileWithRetry(token);
      return user ? { token, user } : null;
    } catch (retryError) {
      if (retryError instanceof ApiError) {
        if (retryError.isUnauthorized) return null;
        if (retryError.isGatewayError) throw retryError;
      }
      throw retryError;
    }
  }
});

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (session) return session;
  redirect("/login");
}

/** App shell — super_admin only (tax/org/field_officer use other portals). */
export async function requireAdminPortalSession(): Promise<Session> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (!canAccessAdminPortal(session.user)) {
    await clearSession();
    redirect("/login?error=admin_portal_only");
  }
  return session;
}

export async function requireAdminPage() {
  const session = await requireSession();
  return { session, allowed: hasAdminSystem(session.user) };
}

/** Best-effort token for POST /auth/logout — skip profile load and avoid refresh latency. */
export async function getAccessTokenForLogout() {
  const existing = await getAccessToken();
  if (existing) return existing;
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return undefined;
  return (await ensureFreshAccessToken()) ?? undefined;
}

export { normalizeTokens };
