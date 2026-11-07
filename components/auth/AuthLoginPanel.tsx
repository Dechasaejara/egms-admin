"use client";

import { LoginForm } from "@/components/forms/LoginForm";
import { OidcLoginButton } from "@/components/auth/OidcLoginButton";
import { OidcSessionResume } from "@/components/auth/OidcSessionResume";
import { t, type Locale } from "@/lib/i18n";

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="login-security-icon-svg">
      <path
        d="M12 3 4 7v6c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V7l-8-4z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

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
              <ShieldIcon />
            </span>
            <span>{t(locale, "login.oidcOnlyHint")}</span>
          </p>
        )}
      </div>
    </div>
  );
}
