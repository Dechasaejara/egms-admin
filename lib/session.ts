import "server-only";
import { cookies, headers } from "next/headers";
import type { AuthTokens } from "@/lib/api/types";
import {
  ACCESS_COOKIE,
  ACCESS_HEADER,
  ALL_ORGS_VALUE,
  AUTH_PROVIDER_COOKIE,
  ORG_COOKIE,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  accessCookieMaxAge,
  authProviderCookieOptions,
  tokenCookieOptions,
  type AuthProviderKind,
} from "@/lib/auth-cookies";

export {
  ACCESS_COOKIE,
  ACCESS_HEADER,
  ALL_ORGS_VALUE,
  ORG_COOKIE,
  REFRESH_COOKIE,
};

function isCookieWriteForbidden(error: unknown) {
  return (
    error instanceof Error &&
    error.message.includes("Cookies can only be modified in a Server Action or Route Handler")
  );
}

export async function storeTokens(
  tokens: AuthTokens,
  provider: AuthProviderKind = "local",
) {
  const store = await cookies();
  store.set(ACCESS_COOKIE, tokens.accessToken, {
    ...tokenCookieOptions(accessCookieMaxAge(tokens.expiresIn)),
  });
  if (tokens.refreshToken) {
    store.set(REFRESH_COOKIE, tokens.refreshToken, {
      ...tokenCookieOptions(REFRESH_MAX_AGE),
    });
  }
  store.set(AUTH_PROVIDER_COOKIE, provider, authProviderCookieOptions());
}

/**
 * RSC and Server Components cannot mutate cookies (Next.js 16).
 * Proxy / server actions persist rotation; return false when only an in-request token is possible.
 */
export async function persistSessionTokens(
  tokens: AuthTokens,
  provider: AuthProviderKind = "local",
): Promise<boolean> {
  try {
    await storeTokens(tokens, provider);
    return true;
  } catch (error) {
    if (isCookieWriteForbidden(error)) return false;
    throw error;
  }
}

export async function clearSession() {
  try {
    const store = await cookies();
    store.delete(ACCESS_COOKIE);
    store.delete(REFRESH_COOKIE);
    store.delete(AUTH_PROVIDER_COOKIE);
    store.delete(ORG_COOKIE);
  } catch (error) {
    if (isCookieWriteForbidden(error)) return;
    throw error;
  }
}

export async function getAuthProvider(): Promise<AuthProviderKind | undefined> {
  const value = (await cookies()).get(AUTH_PROVIDER_COOKIE)?.value;
  return value === "oidc" || value === "local" ? value : undefined;
}

export async function getAccessToken() {
  const forwarded = (await headers()).get(ACCESS_HEADER);
  if (forwarded) return forwarded;
  return (await cookies()).get(ACCESS_COOKIE)?.value;
}

export async function getRefreshToken() {
  return (await cookies()).get(REFRESH_COOKIE)?.value;
}

export async function getSelectedOrganizationId() {
  return (await cookies()).get(ORG_COOKIE)?.value;
}

export async function setSelectedOrganizationId(id: string) {
  const store = await cookies();
  store.set(ORG_COOKIE, id, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
