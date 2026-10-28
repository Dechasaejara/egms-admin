const DEFAULT_ADMIN_PORT = 5001;
const CALLBACK_PATH = "/callback";
const SILENT_RENEW_PATH = "/silent-renew";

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

/** URIs to register on the Keycloak client (auth.md). */
export function getOidcRegisteredRedirectUris() {
  return [getOidcRedirectUrl(), getOidcSilentRenewUrl()];
}

export function getOidcPostLogoutRedirectUrl() {
  return trimUrl(process.env.NEXT_PUBLIC_OIDC_POST_LOGOUT_REDIRECT_URL) || adminOrigin();
}

export function getOidcPostLogoutRedirectUrlForBrowser() {
  if (typeof window !== "undefined") {
    return window.location.origin.replace(/\/$/, "");
  }
  return getOidcPostLogoutRedirectUrl();
}

export function getKeycloakAccountUrl() {
  return trimUrl(process.env.NEXT_PUBLIC_KEYCLOAK_ACCOUNT_URL) || `${getOidcIssuer()}/account`;
}

export function buildKeycloakLogoutUrl(postLogoutRedirectUri: string) {
  const params = new URLSearchParams({
    client_id: getOidcClientId(),
    post_logout_redirect_uri: postLogoutRedirectUri,
  });
  return `${getOidcIssuer()}/protocol/openid-connect/logout?${params.toString()}`;
}
