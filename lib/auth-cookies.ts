export const ACCESS_COOKIE = "egms_at";
export const REFRESH_COOKIE = "egms_rt";
export const AUTH_PROVIDER_COOKIE = "egms_ap";
export const ORG_COOKIE = "egms_org";
export type AuthProviderKind = "local" | "oidc";
export const ALL_ORGS_VALUE = "all";
export const ACCESS_HEADER = "x-egms-access";

export const REFRESH_MAX_AGE = 60 * 60 * 24 * 7;

export type CookieTokens = {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
};

export function tokenCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export function accessCookieMaxAge(expiresIn: number) {
  return Math.max(expiresIn - 30, 30);
}

export function authProviderCookieOptions(maxAge = REFRESH_MAX_AGE) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}
