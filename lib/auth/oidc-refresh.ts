import "server-only";

import {
  logKeycloakToConsole,
  parseKeycloakRequestBody,
  parseKeycloakResponseLog,
} from "@/lib/auth/keycloak-debug-log";
import type { AuthTokens } from "@/lib/api/types";
import { getOidcClientId, getOidcIssuer } from "@/lib/auth/oidc-config";
import {
  isOidcInvalidGrantPayload,
  readRefreshFailureMessage,
  type RefreshFailureReason,
} from "@/lib/auth/session-refresh-policy";

export type OidcRefreshResult =
  | { ok: true; tokens: AuthTokens }
  | { ok: false; reason: RefreshFailureReason; message?: string };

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
  let settled: Response | null = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    let response: Response;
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
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 400 + attempt * 400));
        continue;
      }
      const message = readRefreshFailureMessage(
        null,
        error instanceof Error ? error.message : String(error),
      );
      logKeycloakToConsole({
        at: requestedAt,
        method: "POST",
        path,
        upstreamUrl: url,
        status: 503,
        ok: false,
        request: { query: null, body: requestBodyLog },
        response: null,
        errorMessage: message,
      });
      return { ok: false, reason: "transient", message };
    }

    if ((response.status === 429 || response.status >= 500) && attempt < 2) {
      const waitMs = retryAfterMs(response, 400 + attempt * 400);
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      continue;
    }

    if (response.status === 429 || response.status >= 500) {
      return {
        ok: false,
        reason: "transient",
        message: readRefreshFailureMessage(null, `${response.status} ${response.statusText}`),
      };
    }

    settled = response;
    break;
  }
  if (!settled) {
    return {
      ok: false,
      reason: "transient",
      message: readRefreshFailureMessage(null, "Identity provider unreachable"),
    };
  }

  const responseText = await settled.text();
  const contentType = settled.headers.get("content-type") ?? "application/json";
  logKeycloakToConsole({
    at: requestedAt,
    method: "POST",
    path,
    upstreamUrl: url,
    status: settled.status,
    ok: settled.ok,
    statusText: settled.statusText,
    request: { query: null, body: requestBodyLog },
    response: parseKeycloakResponseLog(responseText, contentType),
    rewritten: false,
  });

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(responseText) as Record<string, unknown>;
  } catch {
    return {
      ok: false,
      reason: settled.ok ? "transient" : "invalid",
      message: readRefreshFailureMessage(
        null,
        settled.statusText || `HTTP ${settled.status}`,
      ),
    };
  }

  if (!settled.ok) {
    return {
      ok: false,
      reason: isOidcInvalidGrantPayload(payload) ? "invalid" : "transient",
      message: readRefreshFailureMessage(
        payload,
        settled.statusText || `HTTP ${settled.status}`,
      ),
    };
  }

  const accessToken = typeof payload.access_token === "string" ? payload.access_token : "";
  if (!accessToken) {
    return {
      ok: false,
      reason: "transient",
      message: readRefreshFailureMessage(payload, "No access_token in refresh response"),
    };
  }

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
