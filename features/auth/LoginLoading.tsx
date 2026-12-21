import { LoginPanelFrame } from "@/features/auth/components/LoginPanelFrame";
import { LoginKeyIcon } from "@/features/auth/components/LoginIcons";
import { Button } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";

export function LoginLoading({ locale }: { locale: Locale }) {
  return (
    <LoginPanelFrame locale={locale}>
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
