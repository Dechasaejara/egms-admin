import "server-only";

import type { AuthTokens } from "@/lib/api/types";
import { getApiBaseUrl } from "@/lib/api/config";
import type { AuthProviderKind } from "@/lib/auth-cookies";
import { attemptOidcTokenRefresh } from "@/lib/auth/oidc-refresh";
import { readRefreshFailureMessage } from "@/lib/auth/session-refresh-policy";
import { normalizeTokens } from "@/lib/auth-tokens";

export {
  accessValidForGateway,
  GATEWAY_ACCESS_SKEW_SECONDS,
  isAccessTokenExpired,
  isAccessTokenUsable,
  safeRedirectPath,
} from "@/lib/auth/access-token";

function refreshRetryAfterMs(response: Response, fallbackMs = 1500) {
  const header = response.headers.get("retry-after")?.trim();
  if (!header) return fallbackMs;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(Math.ceil(seconds * 1000), 8000);
  }
  return fallbackMs;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export { getApiBaseUrl } from "@/lib/api/config";

export type RefreshFailureReason = "invalid" | "transient";

export type RefreshAttemptResult =
  | { ok: true; tokens: AuthTokens }
  | { ok: false; reason: RefreshFailureReason; message?: string };

function unwrapRefreshBody(payload: unknown): unknown {
  if (!payload || typeof payload !== "object") return payload;
  const record = payload as Record<string, unknown>;
  if (record.success === false) return null;
  if ("accessToken" in record || "tokens" in record) return record;
  if ("data" in record && record.data && typeof record.data === "object") {
    return unwrapRefreshBody(record.data);
  }
  return record;
}

async function attemptLocalTokenRefresh(
  refreshToken: string,
  baseUrl: string,
): Promise<RefreshAttemptResult> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(`${baseUrl}/auth/refresh`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
    } catch (error) {
      if (attempt < 2) {
        await sleep(400 + attempt * 400);
        continue;
      }
      return {
        ok: false,
        reason: "transient",
        message: readRefreshFailureMessage(
          null,
          error instanceof Error ? error.message : String(error),
        ),
      };
    }

    if ((response.status === 429 || response.status >= 500) && attempt < 2) {
      await sleep(refreshRetryAfterMs(response, 400 + attempt * 400));
      continue;
    }

    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const payloadRecord =
      payload && typeof payload === "object"
        ? (payload as Record<string, unknown>)
        : null;

    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        reason: "invalid",
        message: readRefreshFailureMessage(
          payloadRecord,
          `${response.status} ${response.statusText}`,
        ),
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        reason: response.status >= 500 ? "transient" : "invalid",
        message: readRefreshFailureMessage(
          payloadRecord,
          `${response.status} ${response.statusText}`,
        ),
      };
    }

    if (!payload) {
      return {
        ok: false,
        reason: "transient",
        message: readRefreshFailureMessage(null, "Invalid refresh response"),
      };
    }

    const tokens = normalizeTokens(
      unwrapRefreshBody(payload) as Parameters<typeof normalizeTokens>[0],
    );
    if (!tokens) {
      return {
        ok: false,
        reason: "transient",
        message: readRefreshFailureMessage(
          payloadRecord,
          "Refresh response missing tokens",
        ),
      };
    }
    return { ok: true, tokens };
  }

  return {
    ok: false,
    reason: "transient",
    message: readRefreshFailureMessage(null, "Unable to refresh session"),
  };
}

export async function attemptTokenRefresh(
  refreshToken: string,
  options: { baseUrl?: string; provider?: AuthProviderKind } = {},
): Promise<RefreshAttemptResult> {
  if (options.provider === "oidc") {
    return attemptOidcTokenRefresh(refreshToken);
  }
  const baseUrl = options.baseUrl ?? getApiBaseUrl();
  return attemptLocalTokenRefresh(refreshToken, baseUrl);
}

export async function fetchRefreshedTokens(
  refreshToken: string,
  options: { baseUrl?: string; provider?: AuthProviderKind } = {},
): Promise<AuthTokens | null> {
  const result = await attemptTokenRefresh(refreshToken, options);
  return result.ok ? result.tokens : null;
}