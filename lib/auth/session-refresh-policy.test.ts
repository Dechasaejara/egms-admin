import { describe, expect, it } from "vitest";
import {
  decideAfterFailedRefresh,
  isOidcInvalidGrantPayload,
  readRefreshFailureMessage,
  sanitizeLoginErrorDetail,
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

describe("readRefreshFailureMessage", () => {
  it("prefers error_description then error then Nest message", () => {
    expect(
      readRefreshFailureMessage({
        error: "invalid_grant",
        error_description: "Session not active",
      }),
    ).toBe("Session not active");
    expect(readRefreshFailureMessage({ error: "temporarily_unavailable" })).toBe(
      "temporarily_unavailable",
    );
    expect(
      readRefreshFailureMessage({
        error: { code: "INTERNAL_ERROR", message: "ThrottlerException: Too Many Requests" },
      }),
    ).toBe("ThrottlerException: Too Many Requests");
    expect(readRefreshFailureMessage(null, "fetch failed")).toBe("fetch failed");
  });
});

describe("sanitizeLoginErrorDetail", () => {
  it("collapses whitespace and truncates", () => {
    expect(sanitizeLoginErrorDetail("  Hello   world  ")).toBe("Hello world");
    expect(sanitizeLoginErrorDetail("x".repeat(300))?.endsWith("…")).toBe(true);
  });

  it("suppresses IdP session/client internals", () => {
    expect(sanitizeLoginErrorDetail("Session doesn't have required client")).toBeUndefined();
    expect(sanitizeLoginErrorDetail("Token is not active")).toBeUndefined();
  });
});
