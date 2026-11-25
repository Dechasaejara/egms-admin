export const OIDC_ACCOUNT_SECURITY_PATH = "/account/security";

export type OidcAccountAction = "UPDATE_PASSWORD" | "UPDATE_PROFILE" | "CONFIGURE_TOTP";

export function oidcAccountSecurityRedirectUrl(origin: string) {
  return `${origin.replace(/\/$/, "")}${OIDC_ACCOUNT_SECURITY_PATH}`;
}

export function parseKcActionStatus(
  params: URLSearchParams,
): "success" | "cancelled" | "error" | null {
  const raw = params.get("kc_action_status")?.trim().toLowerCase();
  if (raw === "success" || raw === "cancelled" || raw === "error") return raw;
  return null;
}