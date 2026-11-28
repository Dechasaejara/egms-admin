import { describe, expect, it } from "vitest";
import { isSessionRenewTransient } from "@/lib/auth/session-renew-error";

describe("isSessionRenewTransient", () => {
  it("matches SESSION_RENEW_TRANSIENT and 5xx duck types", () => {
    expect(
      isSessionRenewTransient({
        status: 503,
        code: "SESSION_RENEW_TRANSIENT",
      }),
    ).toBe(true);
    expect(isSessionRenewTransient({ status: 502, code: "OTHER" })).toBe(true);
    expect(isSessionRenewTransient({ status: 401, code: "UNAUTHORIZED" })).toBe(false);
    expect(isSessionRenewTransient(null)).toBe(false);
  });
});
