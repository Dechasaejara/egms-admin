import { describe, expect, it } from "vitest";
import {
  assertEgmsBearerToken,
  isEgmsBearerAccessToken,
  isLikelyIdToken,
} from "@/lib/auth/oidc-access-token";

function token(payload: Record<string, unknown>) {
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString(
    "base64url",
  );
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${header}.${body}.sig`;
}

describe("oidc-access-token (FRONTEND_AUTH bearer rules)", () => {
  it("accepts access tokens with egms-web audience", () => {
    const access = token({ aud: "egms-web", exp: 9_999_999_999 });
    expect(isEgmsBearerAccessToken(access)).toBe(true);
    expect(() => assertEgmsBearerToken(access)).not.toThrow();
  });

  it("accepts admin portal azp", () => {
    const access = token({ azp: "egms-admin", exp: 9_999_999_999 });
    expect(isEgmsBearerAccessToken(access)).toBe(true);
  });

  it("rejects ID tokens", () => {
    const id = token({ typ: "ID", nonce: "abc" });
    expect(isLikelyIdToken(id)).toBe(true);
    expect(isEgmsBearerAccessToken(id)).toBe(false);
    expect(() => assertEgmsBearerToken(id)).toThrow();
  });

  it("rejects empty bearer", () => {
    expect(() => assertEgmsBearerToken("")).toThrow();
  });
});