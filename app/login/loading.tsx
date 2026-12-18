import { LoginPanelFrame } from "@/components/auth/LoginPanelFrame";
import { LoginKeyIcon } from "@/components/auth/LoginIcons";
import { Button } from "@/components/ui/Button";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

/** Same glass card as idle login — button loading state only. */
export default async function LoginLoading() {
  const locale = await getLocale();
  const name = t(locale, "app.name");

  return (
    <LoginPanelFrame locale={locale} name={name}>
      <section
        className="login-signin-panel"
        aria-label={t(locale, "login.oidcSignIn")}
        role="status"
        aria-live="polite"
      >
        <div className="login-auth-stack">
          <div className="login-oidc login-oidc-stage">
            <Button
              type="button"
              variant="primary"
              layout="full"
              size="lg"
              className="login-oidc-signin"
              icon={<LoginKeyIcon />}
              disabled
              loading
              loadingLabel={t(locale, "common.signingIn")}
              aria-busy
            >
              {t(locale, "login.oidcSignIn")}
            </Button>
          </div>
        </div>
      </section>
    </LoginPanelFrame>
  );
}
