import { describe, expect, it } from "vitest";
import { parseKcActionStatus } from "@/lib/auth/oidc-account-security";

describe("parseKcActionStatus", () => {
  it("reads kc_action_status", () => {
    expect(parseKcActionStatus(new URLSearchParams("kc_action_status=success"))).toBe(
      "success",
    );
    expect(parseKcActionStatus(new URLSearchParams("kc_action_status=cancelled"))).toBe(
      "cancelled",
    );
    expect(parseKcActionStatus(new URLSearchParams())).toBeNull();
  });
});