import "server-only";

import {
  logKeycloakToConsole,
  parseKeycloakRequestBody,
  parseKeycloakResponseLog,
} from "@/lib/auth/keycloak-debug-log";
import type { AuthTokens } from "@/lib/api/types";
import { getOidcClientId, getOidcIssuer } from "@/lib/auth/oidc-config";

type RefreshFailureReason = "invalid" | "transient";

export type OidcRefreshResult =
  | { ok: true; tokens: AuthTokens }
  | { ok: false; reason: RefreshFailureReason };

function oidcInvalidGrant(payload: Record<string, unknown>) {
  const error = payload.error;
  if (typeof error === "string" && error === "invalid_grant") return true;
  const description = payload.error_description;
  return (
    typeof description === "string" &&
    /invalid\s*(refresh|grant)|session\s*not\s*active/i.test(description)
  );
}

function retryAfterMs(response: Response, fallbackMs = 1500) {
  const header = response.headers.get("retry-after")?.trim();
  if (!header) return fallbackMs;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(Math.ceil(seconds * 1000), 8000);
  }
  return fallbackMs;
}

export async function attemptOidcTokenRefresh(
  refreshToken: string,
): Promise<OidcRefreshResult> {
  const issuer = getOidcIssuer();
  const url = `${issuer}/protocol/openid-connect/token`;
  const path = `/protocol/openid-connect/token`;
  const requestBodyText = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: getOidcClientId(),
    refresh_token: refreshToken,
  }).toString();
  const requestBodyLog = parseKeycloakRequestBody(
    requestBodyText,
    "application/x-www-form-urlencoded",
  );
  const requestedAt = new Date().toISOString();
  let response!: Response;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: requestBodyText,
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
    } catch (error) {
      logKeycloakToConsole({
        at: requestedAt,
        method: "POST",
        path,
        upstreamUrl: url,
        status: 503,
        ok: false,
        request: { query: null, body: requestBodyLog },
        response: null,
        errorMessage: error instanceof Error ? error.message : String(error),
      });
      return { ok: false, reason: "transient" };
    }

    if (response.status === 429 && attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, retryAfterMs(response)));
      continue;
    }

    if (response.status === 429 || response.status >= 500) {
      return { ok: false, reason: "transient" };
    }

    break;
  }

  const responseText = await response.text();
  const contentType = response.headers.get("content-type") ?? "application/json";
  logKeycloakToConsole({
    at: requestedAt,
    method: "POST",
    path,
    upstreamUrl: url,
    status: response.status,
    ok: response.ok,
    statusText: response.statusText,
    request: { query: null, body: requestBodyLog },
    response: parseKeycloakResponseLog(responseText, contentType),
    rewritten: false,
  });

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(responseText) as Record<string, unknown>;
  } catch {
    return { ok: false, reason: response.ok ? "transient" : "invalid" };
  }

  if (!response.ok) {
    return { ok: false, reason: oidcInvalidGrant(payload) ? "invalid" : "transient" };
  }

  const accessToken = typeof payload.access_token === "string" ? payload.access_token : "";
  if (!accessToken) return { ok: false, reason: "transient" };

  const expiresIn =
    typeof payload.expires_in === "number"
      ? payload.expires_in
      : typeof payload.expires_in === "string"
        ? Number(payload.expires_in)
        : 300;

  const nextRefresh =
    typeof payload.refresh_token === "string" ? payload.refresh_token : refreshToken;

  return {
    ok: true,
    tokens: {
      accessToken,
      refreshToken: nextRefresh,
      expiresIn: Number.isFinite(expiresIn) ? expiresIn : 300,
      tokenType: typeof payload.token_type === "string" ? payload.token_type : "Bearer",
    },
  };
}

/** @deprecated Use attemptOidcTokenRefresh */
export async function fetchOidcRefreshedTokens(
  refreshToken: string,
): Promise<AuthTokens | null> {
  const result = await attemptOidcTokenRefresh(refreshToken);
  return result.ok ? result.tokens : null;
}
