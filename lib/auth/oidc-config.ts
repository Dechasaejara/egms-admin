const DEFAULT_ADMIN_PORT = 5001;
const CALLBACK_PATH = "/callback";
const SILENT_RENEW_PATH = "/silent-renew";
const LOGIN_PATH = "/login";

function trimUrl(value: string | undefined) {
  return value?.trim().replace(/\/$/, "");
}

export function getOidcIssuer() {
  return (
    trimUrl(process.env.NEXT_PUBLIC_OIDC_AUTHORITY) ||
    trimUrl(process.env.NEXT_PUBLIC_OIDC_ISSUER) ||
    "http://localhost:8080/realms/egms"
  );
}

/**
 * OIDC discovery authority for oidc-client-ts (FRONTEND_AUTH.md).
 * Default: `NEXT_PUBLIC_OIDC_AUTHORITY` — browser talks to Keycloak directly.
 * Set `NEXT_PUBLIC_OIDC_VIA_APP_PROXY=true` only when Keycloak is on the same
 * portal host behind nginx (`https://admin…/realms/egms`).
 */
export function getOidcIssuerForBrowser() {
  const configured = getOidcIssuer();
  if (typeof window === "undefined") return configured;
  if (process.env.NEXT_PUBLIC_OIDC_VIA_APP_PROXY !== "true") return configured;
  try {
    const configuredUrl = new URL(configured);
    const appUrl = new URL(window.location.origin);
    if (configuredUrl.host === appUrl.host) return configured;
    const realm =
      configuredUrl.pathname.match(/^\/realms\/([^/]+)/)?.[1] ?? "egms";
    return `${appUrl.origin.replace(/\/$/, "")}/realms/${realm}`;
  } catch {
    return configured;
  }
}

export function getOidcClientId() {
  return process.env.NEXT_PUBLIC_OIDC_CLIENT_ID?.trim() || "egms-admin";
}

function adminOrigin() {
  const configured = trimUrl(process.env.NEXT_PUBLIC_APP_ORIGIN);
  if (configured) return configured;
  if (typeof window !== "undefined") return window.location.origin.replace(/\/$/, "");
  const port = process.env.PORT?.trim() || String(DEFAULT_ADMIN_PORT);
  return `http://localhost:${port}`;
}

export function getOidcRedirectUrl() {
  return trimUrl(process.env.NEXT_PUBLIC_OIDC_REDIRECT_URL) || `${adminOrigin()}${CALLBACK_PATH}`;
}

/** Browser callback URL (must match the address bar and Keycloak Valid redirect URIs). */
export function getOidcRedirectUrlForBrowser() {
  if (typeof window !== "undefined") {
    return `${window.location.origin.replace(/\/$/, "")}${CALLBACK_PATH}`;
  }
  return getOidcRedirectUrl();
}

export function getOidcSilentRenewUrl() {
  const override = trimUrl(process.env.NEXT_PUBLIC_OIDC_SILENT_RENEW_URL);
  if (override) return override;
  return `${adminOrigin()}${SILENT_RENEW_PATH}`;
}

export function getOidcSilentRenewUrlForBrowser() {
  if (typeof window !== "undefined") {
    return `${window.location.origin.replace(/\/$/, "")}${SILENT_RENEW_PATH}`;
  }
  return getOidcSilentRenewUrl();
}

/** URIs to register on the identity provider client (FRONTEND_AUTH.md). */
export function getOidcRegisteredRedirectUris() {
  return [
    getOidcRedirectUrl(),
    getOidcSilentRenewUrl(),
    `${adminOrigin()}/account/security`,
  ];
}

/**
 * Keycloak Valid post logout redirect URIs must include this (FRONTEND_AUTH.md).
 * App sign-out: EGMS `/auth/logout` then `UserManager.signoutRedirect` → here.
 */
export function getOidcPostLogoutRedirectUrl() {
  return (
    trimUrl(process.env.NEXT_PUBLIC_OIDC_POST_LOGOUT_REDIRECT_URL) ||
    `${adminOrigin()}${LOGIN_PATH}?signed_out=1`
  );
}

export function getOidcPostLogoutRedirectUrlForBrowser() {
  if (typeof window !== "undefined") {
    const configured = trimUrl(process.env.NEXT_PUBLIC_OIDC_POST_LOGOUT_REDIRECT_URL);
    if (configured) return configured;
    return `${window.location.origin.replace(/\/$/, "")}${LOGIN_PATH}?signed_out=1`;
  }
  return getOidcPostLogoutRedirectUrl();
}

export function getKeycloakAccountUrl() {
  return trimUrl(process.env.NEXT_PUBLIC_KEYCLOAK_ACCOUNT_URL) || `${getOidcIssuer()}/account`;
}
