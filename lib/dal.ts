import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { getProfileWithRetry } from "@/lib/api/auth";
import {
  isPermanentAuthRejection,
  permanentAuthRejectionLoginError,
} from "@/lib/auth/permanent-auth-rejection";
import { isSignInCheckConflict } from "@/lib/auth/sign-in-check-conflict";
import { stickyProfileForToken } from "@/lib/auth/sticky-profile";
import { getCachedUserProfile } from "@/lib/auth/session-profile";
import { ApiError } from "@/lib/api/client";
import type { AuthUser } from "@/lib/api/types";
import { canAccessAdminPortal, hasAdminSystem } from "@/lib/auth/permissions";
import {
  accessValidForGateway,
  isAccessTokenExpired,
} from "@/lib/auth/access-token";
import { refreshSessionTokens } from "@/lib/auth/refresh-coordinator";
import { normalizeTokens } from "@/lib/auth-tokens";
import { resolveRefreshProvider } from "@/lib/auth/token-kind";
import { ACCESS_REFRESH_LEEWAY_SECONDS } from "@/lib/auth-cookies";
import { rethrowIfNext } from "@/lib/query";
import {
  clearSession,
  getAccessToken,
  getAuthProvider,
  getRefreshToken,
  persistSessionTokens,
} from "@/lib/session";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type RefreshFailureReason = "invalid" | "transient";

/** Request-scoped: why the last ensureFreshAccessToken refresh failed. */
const refreshFailureState = cache((): {
  reason: RefreshFailureReason | null;
  message?: string;
} => ({
  reason: null,
}));

function noteRefreshFailure(reason: RefreshFailureReason, message?: string) {
  const state = refreshFailureState();
  state.reason = reason;
  state.message = message;
}

/**
 * Refresh failed (invalid or transient) but a refresh cookie is still present.
 * Never wipe here — rotation races and parallel silent-renew often look like
 * invalid_grant while a newer RT is already in flight. Soft bounce lets OIDC
 * resume / retry restore the session. Cookie clears stay on permanent auth,
 * explicit logout, and `/login?reset=1` only.
 */
function rejectUnusableSession(): never {
  const params = new URLSearchParams({ error: "session_renew" });
  const detail = refreshFailureState().message?.trim();
  if (detail) params.set("error_description", detail.slice(0, 280));
  redirect(`/login?${params.toString()}`);
}

async function rejectPermanentAuth(error: unknown): Promise<never> {
  const kind = permanentAuthRejectionLoginError(error) ?? "account_inactive";
  await clearSession();
  redirect(`/login?reset=1&error=${kind}`);
}

export type Session = {
  token: string;
  user: AuthUser;
};

export type AccessOptions = {
  persist?: boolean;
};

const ensureFreshAccessToken = cache(async (): Promise<string | null> => {
  const refreshToken = await getRefreshToken();
  let accessToken = await getAccessToken();
  const provider = resolveRefreshProvider(await getAuthProvider(), accessToken);

  if (accessToken && accessValidForGateway(accessToken)) {
    return accessToken;
  }

  if (!refreshToken) return null;

  let refreshed = await refreshSessionTokens(refreshToken, { provider });
  /** Extra retries on IdP blips — avoid bouncing the user to /login. */
  for (
    let attempt = 0;
    attempt < 2 && !refreshed.ok && refreshed.reason === "transient";
    attempt += 1
  ) {
    await sleep(400 + attempt * 400);
    refreshed = await refreshSessionTokens(refreshToken, { provider });
  }
  if (refreshed.ok) {
    refreshFailureState().reason = null;
    const tokens = normalizeTokens(refreshed.tokens);
    if (!tokens) return null;
    await persistSessionTokens(tokens, provider);
    return tokens.accessToken;
  }

  /**
   * Rotation race: proxy or silent-renew may have already consumed this refresh token
   * and written a newer cookie — retry once with the latest value before giving up.
   */
  if (refreshed.reason === "invalid") {
    await sleep(250);
    const latestRefresh = await getRefreshToken();
    if (latestRefresh && latestRefresh !== refreshToken) {
      refreshed = await refreshSessionTokens(latestRefresh, { provider });
      if (refreshed.ok) {
        refreshFailureState().reason = null;
        const tokens = normalizeTokens(refreshed.tokens);
        if (!tokens) return null;
        await persistSessionTokens(tokens, provider);
        return tokens.accessToken;
      }
    }
  }

  noteRefreshFailure(refreshed.reason, refreshed.message);

  accessToken = await getAccessToken();
  if (accessToken && accessValidForGateway(accessToken)) {
    return accessToken;
  }
  if (refreshed.reason === "transient" && accessToken) {
    return accessToken;
  }
  return null;
});

async function resolveAccessToken(): Promise<string | undefined> {
  const existing = await getAccessToken();
  if (!existing) return (await ensureFreshAccessToken()) ?? undefined;

  if (!accessValidForGateway(existing)) {
    return (await ensureFreshAccessToken()) ?? undefined;
  }

  if (!isAccessTokenExpired(existing, ACCESS_REFRESH_LEEWAY_SECONDS)) {
    return existing;
  }

  /**
   * Inside proactive leeway but still valid for the gateway — avoid a second refresh (OIDC rotation races).
   * `OidcSessionRenew` / proxy keep cookies fresh; refresh here when `exp` is actually past.
   */
  const provider = resolveRefreshProvider(await getAuthProvider(), existing);
  if (provider === "oidc") {
    return existing;
  }

  return (await ensureFreshAccessToken()) ?? existing;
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
  if (!token) {
    const refreshToken = await getRefreshToken();
    if (refreshToken) {
      token =
        (await refreshAndStoreAccessToken()) ??
        (await getAccessToken()) ??
        undefined;
    }
  }
  if (!token) {
    if (await getRefreshToken()) {
      await rejectUnusableSession();
    }
    redirect("/login");
  }

  try {
    return await fn(token);
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) {
      token = await refreshAndStoreAccessToken();
      if (!token) {
        token = (await getAccessToken()) ?? undefined;
      }
      if (!token) {
        if (await getRefreshToken()) {
          await rejectUnusableSession();
        }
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
      if (isPermanentAuthRejection(profileError)) {
        await rejectPermanentAuth(profileError);
      }
      if (profileError instanceof ApiError && profileError.isGatewayError) {
        throw profileError;
      }
      // Do not stack another /auth/me for ordinary 401 — refresh path handles it.
      if (profileError instanceof ApiError && profileError.isUnauthorized) {
        throw profileError;
      }
      user = await getProfileWithRetry(token);
    }
    return user ? { token, user } : null;
  } catch (error) {
    if (isPermanentAuthRejection(error)) {
      await rejectPermanentAuth(error);
    }
    if (error instanceof ApiError && (error.isGatewayError || error.status >= 500)) {
      throw error;
    }
    if (error instanceof ApiError && (error.isRateLimited || isSignInCheckConflict(error))) {
      try {
        const user = await getProfileWithRetry(token);
        return user ? { token, user } : null;
      } catch (retryError) {
        if (isPermanentAuthRejection(retryError)) {
          await rejectPermanentAuth(retryError);
        }
        const sticky = stickyProfileForToken(token);
        if (sticky) return { token, user: sticky };
        if (isSignInCheckConflict(retryError) || isSignInCheckConflict(error)) {
          const stickyRetry = stickyProfileForToken(token);
          if (stickyRetry) return { token, user: stickyRetry };
          const access = await getAccessToken();
          if (access && accessValidForGateway(access)) {
            throw error;
          }
        }
        rethrowIfNext(retryError);
        throw retryError;
      }
    }
    if (!(error instanceof ApiError && error.isUnauthorized)) throw error;
    token = await refreshAndStoreAccessToken();
    if (!token) {
      const refresh = await getRefreshToken();
      const cookieAccess = await getAccessToken();
      if (refresh && cookieAccess) {
        const sticky = stickyProfileForToken(cookieAccess);
        if (sticky) return { token: cookieAccess, user: sticky };
      }
      return null;
    }
    try {
      const user = await getProfileWithRetry(token);
      return user ? { token, user } : null;
    } catch (retryError) {
      if (isPermanentAuthRejection(retryError)) {
        await rejectPermanentAuth(retryError);
      }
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
  if (await getRefreshToken()) {
    await rejectUnusableSession();
  }
  redirect("/login");
}

/** App shell — super_admin only (tax/org/field_officer use other portals). */
export const requireAdminPortalSession = cache(async (): Promise<Session> => {
  const session = await getSession();
  if (!session) {
    if (await getRefreshToken()) {
      await rejectUnusableSession();
    }
    redirect("/login");
  }
  if (!canAccessAdminPortal(session.user)) {
    redirect("/login?reset=1&error=sign_in_rejected");
  }
  return session;
});

export async function requireAdminPage() {
  const session = await requireAdminPortalSession();
  return { session, allowed: hasAdminSystem(session.user) };
}

/** Best-effort token for POST /auth/logout — skip profile load and refresh (local clear is the source of truth). */
export async function getAccessTokenForLogout() {
  return (await getAccessToken()) ?? undefined;
}

export { normalizeTokens };
