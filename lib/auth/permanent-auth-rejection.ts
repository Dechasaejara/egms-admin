/**
 * EGMS 401s that mean the access token is not usable even after refresh
 * (FRONTEND_AUTH.md — inactive/unlinked account, revoked session).
 * Must not trigger refresh storms or sticky-profile fallback.
 */
function readAuthFailure(error: unknown): { status: number; message: string } | null {
  if (!error || typeof error !== "object") return null;
  const status = (error as { status?: unknown }).status;
  const message = (error as { message?: unknown }).message;
  if (typeof status !== "number" || typeof message !== "string") return null;
  return { status, message };
}

export function isPermanentAuthRejection(error: unknown): boolean {
  const failure = readAuthFailure(error);
  if (!failure || failure.status !== 401) return false;
  const message = failure.message.trim().toLowerCase();
  if (!message) return false;
  return (
    message.includes("user account is not active") ||
    message.includes("session ended") ||
    message.includes("account is not active")
  );
}

export function permanentAuthRejectionLoginError(
  error: unknown,
): "account_inactive" | "session_ended" | null {
  if (!isPermanentAuthRejection(error)) return null;
  const failure = readAuthFailure(error);
  const message = failure?.message.trim().toLowerCase() ?? "";
  if (message.includes("session ended")) return "session_ended";
  return "account_inactive";
}
