import type { AuthTokens } from "@/lib/api/types";
import { getApiBaseUrl } from "@/lib/api/config";
import type { AuthProviderKind } from "@/lib/auth-cookies";
import { fetchOidcRefreshedTokens } from "@/lib/auth/oidc-refresh";
import { normalizeTokens } from "@/lib/auth-tokens";

export { getApiBaseUrl } from "@/lib/api/config";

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

export async function fetchRefreshedTokens(
  refreshToken: string,
  options: { baseUrl?: string; provider?: AuthProviderKind } = {},
): Promise<AuthTokens | null> {
  if (options.provider === "oidc") {
    return fetchOidcRefreshedTokens(refreshToken);
  }

  const baseUrl = options.baseUrl ?? getApiBaseUrl();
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
    return null;
  }

  if (!response.ok) return null;

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    return null;
  }

  return normalizeTokens(
    unwrapRefreshBody(payload) as Parameters<typeof normalizeTokens>[0],
  );
}

export function safeRedirectPath(value: string | null | undefined) {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.startsWith("/login")) return "/";
  return value;
}
