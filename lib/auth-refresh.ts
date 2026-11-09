import type { AuthTokens } from "@/lib/api/types";
import { getApiBaseUrl } from "@/lib/api/config";
import type { AuthProviderKind } from "@/lib/auth-cookies";
import { attemptOidcTokenRefresh } from "@/lib/auth/oidc-refresh";
import { normalizeTokens } from "@/lib/auth-tokens";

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

function decodeJwtPayload(token: string): { exp?: number } | null {
  const parts = token.split(".");
  if (parts.length < 2 || !parts[1]) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    return JSON.parse(atob(padded)) as { exp?: number };
  } catch {
    return null;
  }
}

export function isAccessTokenExpired(token: string, leewaySeconds = 30) {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") return false;
  return payload.exp * 1000 <= Date.now() + leewaySeconds * 1000;
}

/** True while the JWT is still within its exp (small clock-skew allowance). */
export function isAccessTokenUsable(token: string, skewSeconds = 5) {
  if (!token.trim()) return false;
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") return true;
  return payload.exp * 1000 > Date.now() - skewSeconds * 1000;
}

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
  for (let attempt = 0; attempt < 2; attempt += 1) {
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
      return { ok: false, reason: "transient" };
    }

    if (response.status === 429 && attempt === 0) {
      await sleep(refreshRetryAfterMs(response));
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

export function safeRedirectPath(value: string | null | undefined) {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.startsWith("/login")) return "/";
  return value;
}
