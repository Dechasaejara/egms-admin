import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getProfile, refreshTokens } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import type { AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { normalizeTokens } from "@/lib/auth-tokens";
import { getAccessToken, getRefreshToken, storeTokens } from "@/lib/session";

export type Session = {
  token: string;
  user: AuthUser;
};

export type AccessOptions = {
  persist?: boolean;
};

async function refreshAccessToken(persist: boolean): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;
  try {
    const tokens = normalizeTokens(await refreshTokens(refreshToken));
    if (!tokens) return null;
    if (persist) await storeTokens(tokens);
    return tokens.accessToken;
  } catch {
    return null;
  }
}

export async function withAccessToken<T>(
  fn: (token: string) => Promise<T>,
  options: AccessOptions = {},
): Promise<T> {
  const persist = options.persist ?? false;
  let token = await getAccessToken();
  if (!token && persist) token = (await refreshAccessToken(true)) ?? undefined;
  if (!token) redirect("/login");
  try {
    return await fn(token);
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized && persist) {
      token = (await refreshAccessToken(true)) ?? undefined;
      if (!token) redirect("/login?reset=1");
      return await fn(token);
    }
    throw error;
  }
}

export const getSession = cache(async (): Promise<Session | null> => {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    const user = await getProfile(token);
    return user ? { token, user } : null;
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) return null;
    throw error;
  }
});

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (session) return session;
  redirect((await getAccessToken()) ? "/login?reset=1" : "/login");
}

export async function requireAdminPage() {
  const session = await requireSession();
  return { session, allowed: hasAdminSystem(session.user) };
}

export { normalizeTokens };
