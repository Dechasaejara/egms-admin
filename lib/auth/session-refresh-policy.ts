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
