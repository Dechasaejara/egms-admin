import { describe, expect, it } from "vitest";
import {
  accessValidForGateway,
  isAccessTokenExpired,
  isAccessTokenUsable,
  safeRedirectPath,
} from "@/lib/auth/access-token";

function jwtWithExp(exp: number) {
  const header = Buffer.from(JSON.stringify({ alg: "RS256" })).toString(
    "base64url",
  );
  const payload = Buffer.from(JSON.stringify({ exp })).toString("base64url");
  return `${header}.${payload}.sig`;
}

describe("safeRedirectPath", () => {
  it("defaults to home", () => {
    expect(safeRedirectPath(undefined)).toBe("/");
  });

  it("rejects open redirects", () => {
    expect(safeRedirectPath("//evil.test")).toBe("/");
    expect(safeRedirectPath("https://evil.test")).toBe("/");
  });

  it("blocks re-entry to login", () => {
    expect(safeRedirectPath("/login")).toBe("/");
    expect(safeRedirectPath("/login?reset=1")).toBe("/");
  });

  it("keeps in-app paths", () => {
    expect(safeRedirectPath("/stamps/orders")).toBe("/stamps/orders");
  });
});

describe("access token expiry", () => {
  it("marks expired tokens", () => {
    const past = Math.floor(Date.now() / 1000) - 120;
    expect(isAccessTokenExpired(jwtWithExp(past), 0)).toBe(true);
    expect(isAccessTokenUsable(jwtWithExp(past))).toBe(false);
    expect(accessValidForGateway(jwtWithExp(past))).toBe(false);
  });

  it("accepts future exp", () => {
    const future = Math.floor(Date.now() / 1000) + 3600;
    expect(isAccessTokenExpired(jwtWithExp(future), 90)).toBe(false);
    expect(accessValidForGateway(jwtWithExp(future))).toBe(true);
  });
});