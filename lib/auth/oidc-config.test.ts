import { afterEach, describe, expect, it, vi } from "vitest";
import { getOidcIssuer, getOidcIssuerForBrowser } from "@/lib/auth/oidc-config";

const env = process.env;

afterEach(() => {
  process.env = { ...env };
  vi.unstubAllGlobals();
});

describe("getOidcIssuer", () => {
  it("defaults to local Keycloak realm (FRONTEND_AUTH.md)", () => {
    delete process.env.NEXT_PUBLIC_OIDC_AUTHORITY;
    delete process.env.NEXT_PUBLIC_OIDC_ISSUER;
    expect(getOidcIssuer()).toBe("http://localhost:8080/realms/egms");
  });

  it("prefers NEXT_PUBLIC_OIDC_AUTHORITY", () => {
    process.env.NEXT_PUBLIC_OIDC_AUTHORITY =
      "https://auth.example.com/realms/egms";
    expect(getOidcIssuer()).toBe("https://auth.example.com/realms/egms");
  });
});

describe("getOidcIssuerForBrowser", () => {
  it("uses configured issuer by default (direct browser → Keycloak)", () => {
    process.env.NEXT_PUBLIC_OIDC_AUTHORITY =
      "https://auth.example.com/realms/egms";
    delete process.env.NEXT_PUBLIC_OIDC_VIA_APP_PROXY;
    vi.stubGlobal("window", {
      location: { origin: "http://localhost:3001" },
    });
    expect(getOidcIssuerForBrowser()).toBe(
      "https://auth.example.com/realms/egms",
    );
  });

  it("rewrites to same-origin /realms only when OIDC_VIA_APP_PROXY=true", () => {
    process.env.NEXT_PUBLIC_OIDC_AUTHORITY =
      "https://admin.example.com/realms/egms";
    process.env.NEXT_PUBLIC_OIDC_VIA_APP_PROXY = "true";
    vi.stubGlobal("window", {
      location: { origin: "https://portal.example.com" },
    });
    expect(getOidcIssuerForBrowser()).toBe(
      "https://portal.example.com/realms/egms",
    );
  });
});