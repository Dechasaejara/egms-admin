import { LoginPanelFrame } from "@/components/auth/LoginPanelFrame";
import { LoginShieldIcon } from "@/components/auth/LoginIcons";
import { Button } from "@/components/ui/Button";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

/** Same sign-in panel as idle login — button loading state only. */
export default async function LoginLoading() {
  const locale = await getLocale();
  const name = t(locale, "app.name");

  return (
    <LoginPanelFrame locale={locale} name={name}>
      <section
        className="login-signin-panel"
        aria-labelledby="login-loading-heading"
        role="status"
        aria-live="polite"
      >
        <h2 id="login-loading-heading" className="login-signin-title">
          {t(locale, "login.signInTitle")}
        </h2>
        <p className="login-signin-lead">{t(locale, "login.body")}</p>
        <div className="login-auth-stack">
          <div className="login-oidc login-oidc-stage">
            <Button
              type="button"
              variant="primary"
              layout="full"
              size="lg"
              className="login-oidc-signin"
              disabled
              loading
              loadingLabel={t(locale, "common.signingIn")}
              aria-busy
            >
              {t(locale, "login.oidcSignIn")}
            </Button>
          </div>
          <p className="login-security-notice">
            <span className="login-security-icon">
              <LoginShieldIcon />
            </span>
            <span>{t(locale, "login.oidcOnlyHint")}</span>
          </p>
        </div>
      </section>
    </LoginPanelFrame>
  );
}
