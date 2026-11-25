import { LoginAlert } from "@/components/auth/LoginAlert";
import { t, type Locale } from "@/lib/i18n";

type Props = {
  locale: Locale;
  signInRejected: boolean;
  sessionExpired: boolean;
  signedOut: boolean;
  oidcConfigError: boolean;
};

export function LoginStatusAlerts({
  locale,
  signInRejected,
  sessionExpired,
  signedOut,
  oidcConfigError,
}: Props) {
  const hasAlert =
    signInRejected || sessionExpired || signedOut || oidcConfigError;
  if (!hasAlert) return null;

  return (
    <div className="login-alerts" aria-live="polite">
      {signedOut ? (
        <LoginAlert>
          <p>{t(locale, "login.signedOut")}</p>
        </LoginAlert>
      ) : null}
      {signInRejected ? (
        <LoginAlert>
          <p>{t(locale, "login.signInRejected")}</p>
        </LoginAlert>
      ) : null}
      {sessionExpired && !signInRejected ? (
        <LoginAlert>
          <p>{t(locale, "login.sessionExpired")}</p>
        </LoginAlert>
      ) : null}
      {oidcConfigError ? (
        <LoginAlert>
          <p>{t(locale, "login.oidcRedirectUriHint")}</p>
        </LoginAlert>
      ) : null}
    </div>
  );
}