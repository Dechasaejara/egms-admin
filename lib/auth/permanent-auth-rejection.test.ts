import { describe, expect, it } from "vitest";
import {
  isPermanentAuthRejection,
  permanentAuthRejectionLoginError,
} from "@/lib/auth/permanent-auth-rejection";

describe("isPermanentAuthRejection", () => {
  it("matches inactive account 401 from /auth/me", () => {
    expect(
      isPermanentAuthRejection({
        status: 401,
        message: "User account is not active",
      }),
    ).toBe(true);
  });

  it("matches session ended", () => {
    expect(
      isPermanentAuthRejection({ status: 401, message: "Session ended" }),
    ).toBe(true);
  });

  it("does not match ordinary expired-token style 401 without message", () => {
    expect(
      isPermanentAuthRejection({ status: 401, message: "Unauthorized" }),
    ).toBe(false);
  });

  it("maps login error query values", () => {
    expect(
      permanentAuthRejectionLoginError({
        status: 401,
        message: "User account is not active",
      }),
    ).toBe("account_inactive");
    expect(
      permanentAuthRejectionLoginError({
        status: 401,
        message: "Session ended",
      }),
    ).toBe("session_ended");
  });
});
