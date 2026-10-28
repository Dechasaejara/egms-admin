import type { AuthTokens } from "@/lib/api/types";
import { getOidcClientId, getOidcIssuer } from "@/lib/auth/oidc-config";

export async function fetchOidcRefreshedTokens(
  refreshToken: string,
): Promise<AuthTokens | null> {
  const issuer = getOidcIssuer();
  const url = `${issuer}/protocol/openid-connect/token`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: getOidcClientId(),
        refresh_token: refreshToken,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return null;
  }

  if (!response.ok) return null;

  let payload: Record<string, unknown>;
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    return null;
  }

  const accessToken = typeof payload.access_token === "string" ? payload.access_token : "";
  if (!accessToken) return null;

  const expiresIn =
    typeof payload.expires_in === "number"
      ? payload.expires_in
      : typeof payload.expires_in === "string"
        ? Number(payload.expires_in)
        : 300;

  const nextRefresh =
    typeof payload.refresh_token === "string" ? payload.refresh_token : refreshToken;

  return {
    accessToken,
    refreshToken: nextRefresh,
    expiresIn: Number.isFinite(expiresIn) ? expiresIn : 300,
    tokenType: typeof payload.token_type === "string" ? payload.token_type : "Bearer",
  };
}
