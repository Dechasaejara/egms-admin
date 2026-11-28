import { describe, expect, it } from "vitest";
import {
  decideAfterFailedRefresh,
  isOidcInvalidGrantPayload,
} from "@/lib/auth/session-refresh-policy";

describe("decideAfterFailedRefresh", () => {
  it("continues when access is still gateway-usable (no wipe)", () => {
    expect(
      decideAfterFailedRefresh({
        accessUsable: true,
        hasRefreshCookie: true,
        failure: "invalid",
      }),
    ).toEqual({ action: "continue_with_access" });
    expect(
      decideAfterFailedRefresh({
        accessUsable: true,
        hasRefreshCookie: true,
        failure: "transient",
      }),
    ).toEqual({ action: "continue_with_access" });
  });

  it("soft-logins on invalid or transient when access is dead but RT cookie exists", () => {
    expect(
      decideAfterFailedRefresh({
        accessUsable: false,
        hasRefreshCookie: true,
        failure: "invalid",
      }),
    ).toEqual({ action: "soft_login", reason: "invalid" });
    expect(
      decideAfterFailedRefresh({
        accessUsable: false,
        hasRefreshCookie: true,
        failure: "transient",
      }),
    ).toEqual({ action: "soft_login", reason: "transient" });
  });

  it("logs in when there is no refresh cookie and access is dead", () => {
    expect(
      decideAfterFailedRefresh({
        accessUsable: false,
        hasRefreshCookie: false,
        failure: "invalid",
      }),
    ).toEqual({ action: "login" });
  });
});

describe("isOidcInvalidGrantPayload", () => {
  it("detects invalid_grant and Token is not active", () => {
    expect(
      isOidcInvalidGrantPayload({
        error: "invalid_grant",
        error_description: "Token is not active",
      }),
    ).toBe(true);
    expect(
      isOidcInvalidGrantPayload({
        error: "temporarily_unavailable",
      }),
    ).toBe(false);
  });
});
