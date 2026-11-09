import "server-only";

export function isRateLimitMessage(message: string | undefined) {
  if (!message) return false;
  return /too many requests/i.test(message) || /throttlerexception/i.test(message);
}

export function isRateLimitResponse(status: number, code?: string, message?: string) {
  if (status === 429) return true;
  if (code === "TOO_MANY_REQUESTS" || code === "THROTTLER_EXCEPTION") return true;
  return isRateLimitMessage(message);
}

export function normalizeRateLimitCode(
  status: number,
  code: string,
  message: string,
) {
  if (isRateLimitResponse(status, code, message)) return "TOO_MANY_REQUESTS";
  return code;
}

export function retryAfterMs(response: Response, fallbackMs = 1500) {
  const header = response.headers.get("retry-after")?.trim();
  if (!header) return fallbackMs;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(Math.ceil(seconds * 1000), 8000);
  }
  const dateMs = Date.parse(header);
  if (Number.isFinite(dateMs)) {
    return Math.min(Math.max(dateMs - Date.now(), 0), 8000);
  }
  return fallbackMs;
}

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
