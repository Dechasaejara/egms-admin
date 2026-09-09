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

export function canUnlockUserLogin(user: AuthUser, now = Date.now()) {
  return userAccountProvider(user) === "LOCAL" && isUserLoginLocked(user, now);
}
