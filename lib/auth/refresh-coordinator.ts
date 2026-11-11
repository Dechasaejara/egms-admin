import type { AuthProviderKind } from "@/lib/auth-cookies";
import {
  attemptTokenRefresh,
  type RefreshAttemptResult,
} from "@/lib/auth-refresh";

let activeRefresh: {
  key: string;
  promise: Promise<RefreshAttemptResult>;
} | null = null;

/** One in-flight refresh per refresh token — avoids Keycloak/Nest rotation races. */
export function refreshSessionTokens(
  refreshToken: string,
  options: { provider?: AuthProviderKind } = {},
): Promise<RefreshAttemptResult> {
  const provider = options.provider ?? "local";
  const key = `${provider}:${refreshToken.length}:${refreshToken.slice(-16)}`;
  if (activeRefresh?.key === key) return activeRefresh.promise;

  const promise = attemptTokenRefresh(refreshToken, { provider }).finally(() => {
    if (activeRefresh?.key === key) activeRefresh = null;
  });
  activeRefresh = { key, promise };
  return promise;
}
