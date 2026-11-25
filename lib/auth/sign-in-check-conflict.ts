import { ApiError } from "@/lib/api/client";
import { isSignInCheckConflictFromParts } from "@/lib/auth/sign-in-check-conflict-parts";

export { isSignInCheckConflictFromParts } from "@/lib/auth/sign-in-check-conflict-parts";

/** Parallel Keycloak user claim — gateway returns 503 (or 409) with a conflict message. */
export function isSignInCheckConflict(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  return isSignInCheckConflictFromParts(error.status, error.code, error.message);
}

export function isTransientSessionProfileError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.isGatewayError ||
      error.isRateLimited ||
      error.status >= 500 ||
      isSignInCheckConflict(error))
  );
}