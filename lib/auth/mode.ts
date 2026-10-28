export function getAuthMode() {
  const raw = process.env.NEXT_PUBLIC_AUTH_MODE?.trim() || "oidc";
  return raw === "hybrid" || raw === "local" ? raw : "oidc";
}

export function isLocalLoginEnabled() {
  const flag = process.env.NEXT_PUBLIC_LOCAL_AUTH_ENABLED?.trim().toLowerCase();
  if (flag === "true" || flag === "1") return true;
  if (flag === "false" || flag === "0") return false;
  return getAuthMode() === "hybrid" || getAuthMode() === "local";
}

export function isOidcPrimary() {
  return getAuthMode() === "oidc";
}
