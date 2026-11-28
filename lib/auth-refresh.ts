import "server-only";

import type { AuthTokens } from "@/lib/api/types";
import { getApiBaseUrl } from "@/lib/api/config";
import type { AuthProviderKind } from "@/lib/auth-cookies";
import { attemptOidcTokenRefresh } from "@/lib/auth/oidc-refresh";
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
  | { ok: false; reason: RefreshFailureReason };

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
    } catch {
      if (attempt < 2) {
        await sleep(400 + attempt * 400);
        continue;
      }
      return { ok: false, reason: "transient" };
    }

    if ((response.status === 429 || response.status >= 500) && attempt < 2) {
      await sleep(refreshRetryAfterMs(response, 400 + attempt * 400));
      continue;
    }

    if (response.status === 401 || response.status === 403) {
      return { ok: false, reason: "invalid" };
    }

    if (!response.ok) {
      return {
        ok: false,
        reason: response.status >= 500 ? "transient" : "invalid",
      };
    }

    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      return { ok: false, reason: "transient" };
    }

    const tokens = normalizeTokens(
      unwrapRefreshBody(payload) as Parameters<typeof normalizeTokens>[0],
    );
    if (!tokens) return { ok: false, reason: "transient" };
    return { ok: true, tokens };
  }

  return { ok: false, reason: "transient" };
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