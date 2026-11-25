import type { AuthUser } from "@/lib/api/types";

export const ACCOUNT_PROVIDERS = ["LOCAL", "OIDC"] as const;

export function userAccountProvider(user: AuthUser) {
  return user.accountProvider ?? "LOCAL";
}

export function isUserLoginLocked(user: AuthUser, now = Date.now()) {
  if ((user.failedLoginCount ?? 0) > 0) return true;
  if (!user.lockedUntil) return false;
  return new Date(user.lockedUntil).getTime() > now;
}

/** Wave 8 — local lock fields and OIDC IdP brute-force when the account is linked. */
export function canUnlockUserLogin(user: AuthUser, now = Date.now()) {
  if (!isUserLoginLocked(user, now)) return false;
  const provider = userAccountProvider(user);
  return provider === "LOCAL" || provider === "OIDC";
}

export function isIdentityProviderLinked(user: AuthUser) {
  const subject = user.externalSubject?.trim();
  return Boolean(subject);
}

export function canLinkIdentityAccount(user: AuthUser) {
  return !isIdentityProviderLinked(user);
}