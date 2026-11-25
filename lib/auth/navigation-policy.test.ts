import { describe, expect, it } from "vitest";
import {
  callbackHasOAuthResponse,
  shouldRedirectAuthenticatedCallbackHome,
} from "@/lib/auth/navigation-policy";

describe("callbackHasOAuthResponse", () => {
  it("detects authorization code", () => {
    expect(callbackHasOAuthResponse({ has: (k) => k === "code" })).toBe(true);
  });

  it("detects error responses", () => {
    expect(callbackHasOAuthResponse({ has: (k) => k === "error" })).toBe(true);
  });

  it("is false for bare /callback", () => {
    expect(callbackHasOAuthResponse({ has: () => false })).toBe(false);
  });
});

describe("shouldRedirectAuthenticatedCallbackHome", () => {
  const base = {
    isPublic: true,
    pathname: "/callback",
    hasAccessCookie: true,
    accessUsable: true,
    searchParams: { has: () => false },
  };

  it("allows OAuth completion when code is present (FRONTEND_AUTH callback)", () => {
    expect(
      shouldRedirectAuthenticatedCallbackHome({
        ...base,
        searchParams: { has: (k) => k === "code" },
      }),
    ).toBe(false);
  });

  it("redirects idle callback visits with a still-valid session", () => {
    expect(shouldRedirectAuthenticatedCallbackHome(base)).toBe(true);
  });

  it("does not redirect protected routes", () => {
    expect(
      shouldRedirectAuthenticatedCallbackHome({
        ...base,
        pathname: "/",
        isPublic: false,
      }),
    ).toBe(false);
  });
});