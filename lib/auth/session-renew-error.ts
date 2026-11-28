/** IdP/gateway refresh blip — keep cookies; show retry UI instead of /login. */
export const SESSION_RENEW_TRANSIENT_CODE = "SESSION_RENEW_TRANSIENT";

export function isSessionRenewTransient(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const record = error as { status?: unknown; code?: unknown };
  if (record.code === SESSION_RENEW_TRANSIENT_CODE) return true;
  return typeof record.status === "number" && record.status >= 500;
}
