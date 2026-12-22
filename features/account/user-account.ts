import type { AuthUser, TemporaryPasswordResult } from "@/lib/api/types";

export const ACCOUNT_PROVIDERS = ["LOCAL", "OIDC"] as const;

export function userAccountProvider(user: AuthUser) {
  return user.accountProvider ?? "LOCAL";
}

/** Prefer `temporaryPassword`; fall back to deprecated `tempPassword`. */
export function temporaryPasswordFrom(result: TemporaryPasswordResult) {
  const primary = result.temporaryPassword?.trim();
  if (primary) return primary;
  const alias = result.tempPassword?.trim();
  return alias || undefined;
}

export function userStatusCode(user: AuthUser) {
  return String(user.status ?? "").toUpperCase();
}

/** Wave 10 — hide reset for DEACTIVATED; OIDC requires a linked identity. */
export function canResetUserPassword(user: AuthUser) {
  if (userStatusCode(user) === "DEACTIVATED") return false;
  if (userAccountProvider(user) === "OIDC") {
    return isIdentityProviderLinked(user);
  }
  return true;
}

export function canShowUserActivate(user: AuthUser) {
  const status = userStatusCode(user);
  return status === "INVITED" || status === "SUSPENDED" || status === "LOCKED";
}

export function canShowUserSuspend(user: AuthUser) {
  return userStatusCode(user) === "ACTIVE";
}

export function isUserLoginLocked(user: AuthUser, now = Date.now()) {
  if ((user.failedLoginCount ?? 0) > 0) return true;
  if (!user.lockedUntil) return false;
  return new Date(user.lockedUntil).getTime() > now;
}

/**
 * Wave 9 — enable Unlock when failedLoginCount > 0 or lockedUntil is future.
 * LOCAL clears EGMS lock; OIDC clears Keycloak brute-force when the user is linked.
 */
export function canUnlockUserLogin(user: AuthUser, now = Date.now()) {
  return isUserLoginLocked(user, now);
}

export function isIdentityProviderLinked(user: AuthUser) {
  const subject = user.externalSubject?.trim();
  return Boolean(subject);
}

export function canLinkIdentityAccount(user: AuthUser) {
  return !isIdentityProviderLinked(user);
}