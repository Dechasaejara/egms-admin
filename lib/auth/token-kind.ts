import type { AuthProviderKind } from "@/lib/auth-cookies";

export function looksLikeJwtAccessToken(token: string) {
  const parts = token.split(".");
  return parts.length === 3 && parts.every((part) => part.length > 0);
}

export function resolveRefreshProvider(
  providerCookie: AuthProviderKind | undefined,
  accessToken: string | undefined,
): AuthProviderKind {
  if (providerCookie === "oidc" || providerCookie === "local") {
    return providerCookie;
  }
  if (accessToken && looksLikeJwtAccessToken(accessToken)) return "oidc";
  return "local";
}
