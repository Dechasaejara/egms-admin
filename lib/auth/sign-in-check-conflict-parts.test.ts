import { describe, expect, it } from "vitest";
import { isSignInCheckConflictFromParts } from "@/lib/auth/sign-in-check-conflict-parts";

describe("isSignInCheckConflictFromParts", () => {
  it("detects 503 sign-in check conflict copy", () => {
    expect(
      isSignInCheckConflictFromParts(
        503,
        "SIGN_IN_CHECK_CONFLICTED",
        "Sign-in check conflicted",
      ),
    ).toBe(true);
  });

  it("ignores unrelated 503", () => {
    expect(
      isSignInCheckConflictFromParts(503, "GATEWAY_ERROR", "upstream down"),
    ).toBe(false);
  });
});