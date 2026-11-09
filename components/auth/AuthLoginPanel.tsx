"use client";

import { LoginForm } from "@/components/forms/LoginForm";
import { LoginShieldIcon } from "@/components/auth/LoginIcons";
import { OidcLoginButton } from "@/components/auth/OidcLoginButton";
import { OidcSessionResume } from "@/components/auth/OidcSessionResume";
import { t, type Locale } from "@/lib/i18n";

export function AuthLoginPanel({
  locale,
  nextPath,
  oidcPrimary,
  localLoginEnabled,
  skipOidcResume,
}: {
  locale: Locale;
  nextPath: string;
  oidcPrimary: boolean;
  localLoginEnabled: boolean;
  skipOidcResume?: boolean;
}) {
  return (
    <div className="login-signin-panel">
      <h2 className="login-signin-title">{t(locale, "login.signInTitle")}</h2>
      <p className="login-signin-lead">{t(locale, "login.body")}</p>

      <div className="login-auth-stack">
        {oidcPrimary ? (
          <OidcSessionResume locale={locale} nextPath={nextPath} skip={skipOidcResume} />
        ) : null}
        <OidcLoginButton locale={locale} nextPath={nextPath} />

        {localLoginEnabled ? (
          <>
            {oidcPrimary ? (
              <p className="login-auth-divider">
                <span>{t(locale, "login.localDevDivider")}</span>
              </p>
            ) : null}
            <LoginForm locale={locale} nextPath={nextPath} />
            {oidcPrimary ? (
              <p className="login-auth-local-hint">{t(locale, "login.localDevHint")}</p>
            ) : null}
          </>
        ) : (
          <p className="login-security-notice">
            <span className="login-security-icon">
              <LoginShieldIcon />
            </span>
            <span>{t(locale, "login.oidcOnlyHint")}</span>
          </p>
        )}
      </div>
    </div>
  );
}
