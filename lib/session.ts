import "server-only";
import { cookies, headers } from "next/headers";
import type { AuthTokens } from "@/lib/api/types";
import {
  ACCESS_COOKIE,
  ACCESS_HEADER,
  ALL_ORGS_VALUE,
  ORG_COOKIE,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  accessCookieMaxAge,
  tokenCookieOptions,
} from "@/lib/auth-cookies";

export {
  ACCESS_COOKIE,
  ACCESS_HEADER,
  ALL_ORGS_VALUE,
  ORG_COOKIE,
  REFRESH_COOKIE,
};

export async function storeTokens(tokens: AuthTokens) {
  const store = await cookies();
  store.set(ACCESS_COOKIE, tokens.accessToken, {
    ...tokenCookieOptions(accessCookieMaxAge(tokens.expiresIn)),
  });
  if (tokens.refreshToken) {
    store.set(REFRESH_COOKIE, tokens.refreshToken, {
      ...tokenCookieOptions(REFRESH_MAX_AGE),
    });
  }
}

export async function clearSession() {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
  store.delete(ORG_COOKIE);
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
