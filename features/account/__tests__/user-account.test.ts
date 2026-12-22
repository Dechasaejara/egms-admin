import { describe, expect, it } from "vitest";
import type { AuthUser } from "@/lib/api/types";
import {
  canLinkIdentityAccount,
  canResetUserPassword,
  canShowUserActivate,
  canShowUserSuspend,
  canUnlockUserLogin,
  isIdentityProviderLinked,
  temporaryPasswordFrom,
} from "@/features/account/user-account";

const base: AuthUser = {
  id: "u1",
  username: "test",
  email: "t@example.com",
  userType: "PLATFORM_ADMIN",
};

describe("canUnlockUserLogin", () => {
  it("allows unlock for locked LOCAL accounts", () => {
    expect(
      canUnlockUserLogin({
        ...base,
        accountProvider: "LOCAL",
        failedLoginCount: 3,
      }),
    ).toBe(true);
  });

  it("allows unlock for locked OIDC accounts (Keycloak brute-force)", () => {
    expect(
      canUnlockUserLogin({
        ...base,
        accountProvider: "OIDC",
        lockedUntil: new Date(Date.now() + 60_000).toISOString(),
      }),
    ).toBe(true);
  });

  it("denies unlock when not locked", () => {
    expect(
      canUnlockUserLogin({
        ...base,
        accountProvider: "LOCAL",
        failedLoginCount: 0,
        lockedUntil: null,
      }),
    ).toBe(false);
  });
});

describe("identity link", () => {
  it("detects linked subject", () => {
    expect(
      isIdentityProviderLinked({ ...base, externalSubject: "sub-1" }),
    ).toBe(true);
  });

  it("offers link when subject is missing", () => {
    expect(canLinkIdentityAccount({ ...base, externalSubject: null })).toBe(true);
    expect(canLinkIdentityAccount({ ...base, externalSubject: "sub" })).toBe(false);
  });
});

describe("wave 10 temporary password", () => {
  it("prefers temporaryPassword over tempPassword", () => {
    expect(
      temporaryPasswordFrom({
        ...base,
        temporaryPassword: "New!Pass",
        tempPassword: "Old",
      }),
    ).toBe("New!Pass");
    expect(
      temporaryPasswordFrom({
        ...base,
        tempPassword: "AliasOnly",
      }),
    ).toBe("AliasOnly");
  });

  it("hides reset for deactivated and unlinked OIDC", () => {
    expect(canResetUserPassword({ ...base, status: "DEACTIVATED" })).toBe(false);
    expect(
      canResetUserPassword({
        ...base,
        accountProvider: "OIDC",
        externalSubject: null,
      }),
    ).toBe(false);
    expect(
      canResetUserPassword({
        ...base,
        accountProvider: "OIDC",
        externalSubject: "sub",
      }),
    ).toBe(true);
    expect(canResetUserPassword({ ...base, accountProvider: "LOCAL" })).toBe(true);
  });

  it("gates activate and suspend by status", () => {
    expect(canShowUserActivate({ ...base, status: "INVITED" })).toBe(true);
    expect(canShowUserActivate({ ...base, status: "LOCKED" })).toBe(true);
    expect(canShowUserActivate({ ...base, status: "ACTIVE" })).toBe(false);
    expect(canShowUserSuspend({ ...base, status: "ACTIVE" })).toBe(true);
    expect(canShowUserSuspend({ ...base, status: "INVITED" })).toBe(false);
  });
});