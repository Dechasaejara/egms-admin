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

/** Keycloak / gateway internals — never surface on the login card. */
const LOGIN_ERROR_DETAIL_SUPPRESS =
  /required\s+client|session\s+doesn'?t\s+have|client\s+not\s+found|invalid\s+client|unauthorized\s+client|session\s+not\s+active|token\s+is\s+not\s+active|expired/i;

function trimLoginErrorDetail(value?: string | null) {
  const trimmed = value?.replace(/\s+/g, " ").trim();
  if (!trimmed) return undefined;
  return trimmed.length > LOGIN_ERROR_DETAIL_MAX
    ? `${trimmed.slice(0, LOGIN_ERROR_DETAIL_MAX)}…`
    : trimmed;
}

/** Safe IdP / gateway message for login UI (no tokens / no Keycloak internals). */
export function sanitizeLoginErrorDetail(value?: string | null) {
  const trimmed = trimLoginErrorDetail(value);
  if (!trimmed) return undefined;
  if (LOGIN_ERROR_DETAIL_SUPPRESS.test(trimmed)) return undefined;
  return trimmed;
}

/**
 * Prefer OAuth `error_description`, then `error`, then Nest `{ error: { message } }`.
 * Used for refresh classification — keeps raw IdP text (not login UI).
 */
export function readRefreshFailureMessage(
  payload: Record<string, unknown> | null | undefined,
  fallback?: string | null,
) {
  if (payload) {
    const description = payload.error_description;
    if (typeof description === "string") {
      const next = trimLoginErrorDetail(description);
      if (next) return next;
    }
    const error = payload.error;
    if (typeof error === "string") {
      const next = trimLoginErrorDetail(error);
      if (next) return next;
    }
    if (error && typeof error === "object") {
      const nested = error as { message?: unknown; code?: unknown };
      if (typeof nested.message === "string") {
        const next = trimLoginErrorDetail(nested.message);
        if (next) return next;
      }
      if (typeof nested.code === "string") {
        const next = trimLoginErrorDetail(nested.code);
        if (next) return next;
      }
    }
    if (typeof payload.message === "string") {
      const next = trimLoginErrorDetail(payload.message);
      if (next) return next;
    }
  }
  return trimLoginErrorDetail(fallback);
}
