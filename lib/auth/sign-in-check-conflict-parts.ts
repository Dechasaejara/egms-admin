/** Shared detector for gateway 503/409 parallel Keycloak user claim (no api/client import). */
export function isSignInCheckConflictFromParts(
  status: number,
  code: string,
  message: string,
): boolean {
  if (status !== 503 && status !== 409) return false;

  const normalized = code.toUpperCase();
  if (normalized.includes("SIGN_IN") && normalized.includes("CONFLICT")) return true;
  if (normalized === "SIGN_IN_CHECK_CONFLICTED") return true;

  const lower = message.toLowerCase();
  return (
    lower.includes("sign-in check conflict") ||
    lower.includes("sign in check conflict") ||
    lower.includes("sign-in check conflicted") ||
    (lower.includes("keycloak") && lower.includes("conflict"))
  );
}