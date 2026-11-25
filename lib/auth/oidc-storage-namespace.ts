import { getOidcClientId } from "@/lib/auth/oidc-config";

/** Per Keycloak client — avoids oidc-client state collisions between admin / org / tax portals. */
export function oidcStorageNamespace() {
  const clientId = getOidcClientId().replace(/[^a-zA-Z0-9_-]/g, "_");
  return `egms_oidc_${clientId}`;
}
