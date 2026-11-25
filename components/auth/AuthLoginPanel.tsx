"use client";

import { LoginForm } from "@/components/forms/LoginForm";
import { LoginShieldIcon } from "@/components/auth/LoginIcons";
import { OidcLoginButton } from "@/components/auth/OidcLoginButton";
import { useOidcSessionResume } from "@/components/auth/useOidcSessionResume";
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
  const resumeCompleting = useOidcSessionResume(
    nextPath,
    oidcPrimary && !skipOidcResume,
  );

  return (
    <section className="login-signin-panel" aria-labelledby="login-signin-heading">
      <h2 id="login-signin-heading" className="login-signin-title">
        {t(locale, "login.signInTitle")}
      </h2>
      <p className="login-signin-lead">{t(locale, "login.body")}</p>

      <div className="login-auth-stack">
        <OidcLoginButton
          locale={locale}
          nextPath={nextPath}
          resumeCompleting={oidcPrimary ? resumeCompleting : false}
        />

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
    </section>
  );
}