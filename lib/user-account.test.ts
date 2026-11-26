import { describe, expect, it } from "vitest";
import type { AuthUser } from "@/lib/api/types";
import {
  canLinkIdentityAccount,
  canUnlockUserLogin,
  isIdentityProviderLinked,
} from "@/lib/user-account";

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