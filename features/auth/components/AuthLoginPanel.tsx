"use client";

import { LoginForm } from "@/features/auth/components/LoginForm";
import { OidcLoginButton } from "@/features/auth/components/OidcLoginButton";
import { useOidcSessionResume } from "@/features/auth/components/useOidcSessionResume";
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
    <section className="login-signin-panel" aria-label={t(locale, "login.oidcSignIn")}>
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
              <p className="login-auth-local-hint">
                {t(locale, "login.localDevHint")}
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    </section>
  );
}
