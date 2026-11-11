export const ACCESS_COOKIE = "egms_at";
export const REFRESH_COOKIE = "egms_rt";
export const AUTH_PROVIDER_COOKIE = "egms_ap";
export const ORG_COOKIE = "egms_org";
export type AuthProviderKind = "local" | "oidc";
export const ALL_ORGS_VALUE = "all";
export const ACCESS_HEADER = "x-egms-access";

/** Minimum browser session window (refresh cookie + provider cookie). */
export const SESSION_MIN_SECONDS = 60 * 60 * 24 * 3;

function resolveAccessRefreshLeeWaySeconds() {
  const fromEnv = Number(process.env.EGMS_ACCESS_REFRESH_LEEWAY_SECONDS);
  if (Number.isFinite(fromEnv) && fromEnv >= 0) {
    return Math.floor(fromEnv);
  }
  /** Short Keycloak access TTL + large leeway caused refresh on every navigation (rotation races). */
  return 90;
}

/** Refresh access tokens this many seconds before JWT exp (proxy + DAL). */
export const ACCESS_REFRESH_LEEWAY_SECONDS = resolveAccessRefreshLeeWaySeconds();

function resolveRefreshMaxAge() {
  const fromEnv = Number(process.env.EGMS_SESSION_REFRESH_MAX_AGE);
  if (Number.isFinite(fromEnv) && fromEnv >= SESSION_MIN_SECONDS) {
    return Math.floor(fromEnv);
  }
  return Math.max(60 * 60 * 24 * 7, SESSION_MIN_SECONDS);
}

export const REFRESH_MAX_AGE = resolveRefreshMaxAge();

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
