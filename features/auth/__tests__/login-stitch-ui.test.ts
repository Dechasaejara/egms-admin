import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { t } from "@/lib/i18n";
import { resolveLoginPageModel } from "@/features/auth/login-page-model";

const root = resolve(__dirname, "../../..");

function read(rel: string) {
  return readFileSync(resolve(root, rel), "utf8");
}

describe("Stitch login layout", () => {
  it("ships the Ministry backdrop asset", () => {
    expect(
      existsSync(resolve(root, "public/images/egms-login-backdrop.jpg")),
    ).toBe(true);
  });

  it("renders the photographic frame with accessible brand title", () => {
    const frame = read("features/auth/components/LoginPanelFrame.tsx");
    expect(frame).toContain('login-shell--stitch');
    expect(frame).toContain('/images/egms-login-backdrop.jpg');
    expect(frame).toContain("login-scrim");
    expect(frame).toContain("login-sso-card");
    expect(frame).toContain("login-footer");
    expect(frame).toContain('className="sr-only"');
    expect(frame).toContain("login.republic");
    expect(frame).not.toContain("AppLogo");
    expect(frame).not.toContain("login-glass-brand");
  });

  it("keeps chrome controls and lower-center stage in CSS", () => {
    const css = read("app/globals.css");
    expect(css).toContain(".login-shell--stitch");
    expect(css).toContain("login-backdrop-image");
    expect(css).toContain("justify-content: flex-end");
    expect(css).toContain("var(--stitch-logo-blue)");
    expect(css).toContain("var(--stitch-login-surface)");
    expect(css).toContain("var(--stitch-shadow-2xl)");
    expect(css).not.toMatch(/\.login-shell--stitch[^{]*\{[^}]*#[0-9a-fA-F]{3,8}/);
  });

  it("uses logo-blue SSO CTA with forward arrow", () => {
    const button = read("features/auth/components/OidcLoginButton.tsx");
    expect(button).toContain("LoginArrowForwardIcon");
    expect(button).toContain("trailingIcon");
    expect(button).not.toContain("LoginKeyIcon");
  });

  it("wires change-password into the Stitch frame", () => {
    const page = read("app/login/change-password/page.tsx");
    expect(page).toContain("LoginPanelFrame");
    expect(page).toContain("showTagline={false}");
    expect(page).toContain("ChangePasswordForm");
  });

  it("exposes EN + AM copy for the Stitch login strings", () => {
    expect(t("en", "login.oidcSignIn")).toBe("Sign in with SSO");
    expect(t("am", "login.oidcSignIn")).toBe("በSSO ይግቡ");
    expect(t("en", "login.tagline")).toBe("Transparent • Compliant • Trusted");
    expect(t("am", "login.tagline")).toBe("ግልጽ • ተገዢ • ታማኝ");
    expect(t("en", "login.copyright")).toContain("Ministry of Revenues");
    expect(t("am", "login.copyright")).toContain("የገቢዎች ሚኒስቴር");
    expect(t("en", "login.republic")).toContain("Ethiopia");
    expect(t("am", "login.ssoCardLabel")).toBeTruthy();
  });

  it("exports fixed dark login chrome tokens", () => {
    const css = read("components/ds-next/tokens.css");
    expect(css).toContain("--stitch-login-surface: #051322");
    expect(css).toContain("--stitch-login-surface-container-low: #091a2e");
    expect(css).toContain("--stitch-on-logo-blue: #ffffff");
    expect(css).toContain("--stitch-shadow-2xl:");
  });
});

describe("resolveLoginPageModel", () => {
  it("preserves actionable alerts and resume skip flags", () => {
    const model = resolveLoginPageModel({
      next: "/users",
      reset: "1",
      error: "sign_in_rejected",
      error_description: "nope",
    });
    expect(model.nextPath).toBe("/users");
    expect(model.skipOidcResume).toBe(true);
    expect(model.alerts.signInRejected).toBe(true);
    expect(model.alerts.errorDescription).toBeTruthy();
  });

  it("stays quiet for session expiry query params", () => {
    const model = resolveLoginPageModel({
      error: "session_expired",
    });
    expect(model.alerts.signInRejected).toBe(false);
    expect(model.alerts.accountInactive).toBe(false);
    expect(model.alerts.oidcConfigError).toBe(false);
    expect(model.alerts.errorDescription).toBeUndefined();
  });
});
