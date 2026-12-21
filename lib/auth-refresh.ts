import "server-only";

import type { AuthTokens } from "@/lib/api/types";
import { ApiError, apiRequest } from "@/lib/api/client";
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

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export { getApiBaseUrl } from "@/lib/api/config";

export type RefreshFailureReason = "invalid" | "transient";

export type RefreshAttemptResult =
  | { ok: true; tokens: AuthTokens }
  | { ok: false; reason: RefreshFailureReason; message?: string };

async function attemptLocalTokenRefresh(
  refreshToken: string,
): Promise<RefreshAttemptResult> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const payload = await apiRequest<unknown>("/auth/refresh", {
        method: "POST",
        body: { refreshToken },
        timeoutMs: 8000,
        maxAttempts: 1,
      });
      const tokens = normalizeTokens(
        payload as Parameters<typeof normalizeTokens>[0],
      );
      if (!tokens) {
        return {
          ok: false,
          reason: "transient",
          message: readRefreshFailureMessage(null, "Refresh response missing tokens"),
        };
      }
      return { ok: true, tokens };
    } catch (error) {
      if (error instanceof ApiError) {
        if ((error.status === 429 || error.status >= 500) && attempt < 2) {
          await sleep(400 + attempt * 400);
          continue;
        }
        if (error.status === 401 || error.status === 403) {
          return {
            ok: false,
            reason: "invalid",
            message: readRefreshFailureMessage(
              { message: error.message, code: error.code },
              error.message,
            ),
          };
        }
        if (error.isGatewayUnreachable && attempt < 2) {
          await sleep(400 + attempt * 400);
          continue;
        }
        return {
          ok: false,
          reason: error.status >= 500 || error.isGatewayUnreachable ? "transient" : "invalid",
          message: readRefreshFailureMessage(
            { message: error.message, code: error.code },
            error.message,
          ),
        };
      }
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
  return attemptLocalTokenRefresh(refreshToken);
}

export async function fetchRefreshedTokens(
  refreshToken: string,
  options: { baseUrl?: string; provider?: AuthProviderKind } = {},
): Promise<AuthTokens | null> {
  const result = await attemptTokenRefresh(refreshToken, options);
  return result.ok ? result.tokens : null;
}