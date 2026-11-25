const STORAGE_KEY = "egms_gateway_net_fail";
const RATE_LIMIT_STORAGE_KEY = "egms_gateway_rate_limit";

/** Pause live RSC polling after a gateway transport failure (client-only). */
export const GATEWAY_NETWORK_BACKOFF_MS = 120_000;

/** Pause live refresh after HTTP 429 so list pages do not hammer the throttler. */
export const GATEWAY_RATE_LIMIT_BACKOFF_MS = 60_000;

export function markGatewayNetworkFailure() {
  try {
    sessionStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    /* private mode */
  }
}

export function clearGatewayNetworkFailure() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* private mode */
  }
}

export function gatewayNetworkBackoffRemainingMs(): number {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    const at = Number(raw);
    if (!Number.isFinite(at)) return 0;
    return Math.max(0, GATEWAY_NETWORK_BACKOFF_MS - (Date.now() - at));
  } catch {
    return 0;
  }
}

export function markGatewayRateLimitFailure() {
  try {
    sessionStorage.setItem(RATE_LIMIT_STORAGE_KEY, String(Date.now()));
  } catch {
    /* private mode */
  }
}

export function clearGatewayRateLimitFailure() {
  try {
    sessionStorage.removeItem(RATE_LIMIT_STORAGE_KEY);
  } catch {
    /* private mode */
  }
}

export function gatewayRateLimitBackoffRemainingMs(): number {
  try {
    const raw = sessionStorage.getItem(RATE_LIMIT_STORAGE_KEY);
    if (!raw) return 0;
    const at = Number(raw);
    if (!Number.isFinite(at)) return 0;
    return Math.max(0, GATEWAY_RATE_LIMIT_BACKOFF_MS - (Date.now() - at));
  } catch {
    return 0;
  }
}

/** Longest active client backoff (network or rate limit). */
export function gatewayPollBackoffRemainingMs(): number {
  return Math.max(gatewayNetworkBackoffRemainingMs(), gatewayRateLimitBackoffRemainingMs());
}

export function isGatewayRateLimitFailure(status: number, code: string) {
  return status === 429 || code === "TOO_MANY_REQUESTS" || code === "THROTTLER_EXCEPTION";
}

export function isGatewayNetworkFailureCode(code: string, status: number) {
  if (status !== 503) return false;
  return (
    code === "ECONNREFUSED" ||
    code === "NETWORK_ERROR" ||
    code === "ETIMEDOUT" ||
    code === "UND_ERR_CONNECT_TIMEOUT" ||
    code === "UND_ERR_HEADERS_TIMEOUT" ||
    code === "UND_ERR_SOCKET" ||
    code === "ENOTFOUND" ||
    code === "ECONNRESET" ||
    code === "EAI_AGAIN" ||
    code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE"
  );
}