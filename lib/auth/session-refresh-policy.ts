/**
 * Pure post-refresh decisions for proxy / DAL.
 * Keep access-usable sessions alive; only end the session when refresh is
 * confirmed invalid and access cannot call the gateway.
 */

export type RefreshFailureReason = "invalid" | "transient";

export type SessionRefreshDecision =
  | { action: "continue_with_access" }
  | { action: "soft_login"; reason: "invalid" | "transient" }
  | { action: "login" };

export function decideAfterFailedRefresh(input: {
  accessUsable: boolean;
  hasRefreshCookie: boolean;
  failure: RefreshFailureReason;
}): SessionRefreshDecision {
  if (input.accessUsable) {
    return { action: "continue_with_access" };
  }
  if (!input.hasRefreshCookie) {
    return { action: "login" };
  }
  /**
   * Do not wipe cookies here — a parallel silent renew may already have written
   * a newer RT. Soft login lets a still-valid access cookie recover on /login;
   * DAL clears only after it sees a confirmed-dead refresh in its cookie jar.
   */
  return { action: "soft_login", reason: input.failure };
}

export function isOidcInvalidGrantPayload(payload: Record<string, unknown>) {
  const error = payload.error;
  if (typeof error === "string" && error === "invalid_grant") return true;
  const description = payload.error_description;
  return (
    typeof description === "string" &&
    /invalid\s*(refresh|grant)|session\s*not\s*active|token\s*is\s*not\s*active/i.test(
      description,
    )
  );
}

const LOGIN_ERROR_DETAIL_MAX = 280;

/** Safe IdP / gateway message for login `error_description` (no tokens). */
export function sanitizeLoginErrorDetail(value?: string | null) {
  const trimmed = value?.replace(/\s+/g, " ").trim();
  if (!trimmed) return undefined;
  return trimmed.length > LOGIN_ERROR_DETAIL_MAX
    ? `${trimmed.slice(0, LOGIN_ERROR_DETAIL_MAX)}…`
    : trimmed;
}

/**
 * Prefer OAuth `error_description`, then `error`, then Nest `{ error: { message } }`.
 */
export function readRefreshFailureMessage(
  payload: Record<string, unknown> | null | undefined,
  fallback?: string | null,
) {
  if (payload) {
    const description = payload.error_description;
    if (typeof description === "string") {
      const next = sanitizeLoginErrorDetail(description);
      if (next) return next;
    }
    const error = payload.error;
    if (typeof error === "string") {
      const next = sanitizeLoginErrorDetail(error);
      if (next) return next;
    }
    if (error && typeof error === "object") {
      const nested = error as { message?: unknown; code?: unknown };
      if (typeof nested.message === "string") {
        const next = sanitizeLoginErrorDetail(nested.message);
        if (next) return next;
      }
      if (typeof nested.code === "string") {
        const next = sanitizeLoginErrorDetail(nested.code);
        if (next) return next;
      }
    }
    if (typeof payload.message === "string") {
      const next = sanitizeLoginErrorDetail(payload.message);
      if (next) return next;
    }
  }
  return sanitizeLoginErrorDetail(fallback);
}
