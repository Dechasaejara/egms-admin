import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { getProfileWithRetry, refreshTokens } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import type { AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { normalizeTokens } from "@/lib/auth-tokens";
import { resolveRefreshProvider } from "@/lib/auth/token-kind";
import {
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
  try {
    const tokens = normalizeTokens(await refreshTokens(refreshToken, provider));
    if (!tokens) return null;
    await storeTokens(tokens, provider);
    return tokens.accessToken;
  } catch {
    return null;
  }
});

async function resolveAccessToken(): Promise<string | undefined> {
  const existing = await getAccessToken();
  if (existing) return existing;
  const provider = resolveRefreshProvider(await getAuthProvider(), undefined);
  if (provider === "oidc") return undefined;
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
      const provider = resolveRefreshProvider(await getAuthProvider(), token);
      if (provider === "oidc") redirect("/login");
      token = await refreshAndStoreAccessToken();
      if (!token) redirect("/login?reset=1");
      return await fn(token);
    }
    throw error;
  }
}

export const getSession = cache(async (): Promise<Session | null> => {
  let token = await resolveAccessToken();
  if (!token) return null;

  try {
    const user = await getProfileWithRetry(token);
    return user ? { token, user } : null;
  } catch (error) {
    if (!(error instanceof ApiError && error.isUnauthorized)) throw error;
    if (resolveRefreshProvider(await getAuthProvider(), token) === "oidc") return null;
    token = await refreshAndStoreAccessToken();
    if (!token) return null;
    try {
      const user = await getProfileWithRetry(token);
      return user ? { token, user } : null;
    } catch (retryError) {
      if (retryError instanceof ApiError && retryError.isUnauthorized) return null;
      throw retryError;
    }
  }
});

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (session) return session;
  if ((await getAuthProvider()) === "oidc") redirect("/login");
  redirect((await getRefreshToken()) ? "/login?reset=1" : "/login");
}

export async function requireAdminPage() {
  const session = await requireSession();
  return { session, allowed: hasAdminSystem(session.user) };
}

export async function getAccessTokenForLogout() {
  const existing = await getAccessToken();
  if (existing) return existing;
  if (resolveRefreshProvider(await getAuthProvider(), undefined) === "oidc") {
    return undefined;
  }
  return (await ensureFreshAccessToken()) ?? undefined;
}

export { normalizeTokens };
