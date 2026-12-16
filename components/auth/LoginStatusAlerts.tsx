import { LoginAlert } from "@/components/auth/LoginAlert";
import { t, type Locale } from "@/lib/i18n";

type Props = {
  locale: Locale;
  signInRejected: boolean;
  accountInactive?: boolean;
  sessionEnded?: boolean;
  sessionExpired: boolean;
  sessionRenew?: boolean;
  oidcConfigError: boolean;
  /** Backend / IdP detail from `error_description` when present. */
  errorDescription?: string;
};

export function LoginStatusAlerts({
  locale,
  signInRejected,
  accountInactive = false,
  sessionEnded = false,
  sessionExpired,
  sessionRenew = false,
  oidcConfigError,
  errorDescription,
}: Props) {
  const detail = errorDescription?.trim() || undefined;
  const hasAlert =
    signInRejected ||
    accountInactive ||
    sessionEnded ||
    sessionExpired ||
    sessionRenew ||
    oidcConfigError ||
    Boolean(detail);
  if (!hasAlert) return null;

  return (
    <div className="login-alerts" aria-live="polite">
      {accountInactive ? (
        <LoginAlert>
          <p>{detail || t(locale, "login.accountInactive")}</p>
        </LoginAlert>
      ) : null}
      {sessionEnded && !accountInactive ? (
        <LoginAlert>
          <p>{detail || t(locale, "login.sessionEnded")}</p>
        </LoginAlert>
      ) : null}
      {signInRejected && !accountInactive ? (
        <LoginAlert>
          <p>{detail || t(locale, "login.signInRejected")}</p>
        </LoginAlert>
      ) : null}
      {sessionRenew && !sessionExpired && !signInRejected && !accountInactive ? (
        <LoginAlert>
          <p>{detail || t(locale, "login.sessionRenew")}</p>
        </LoginAlert>
      ) : null}
      {sessionExpired && !signInRejected && !accountInactive && !sessionEnded ? (
        <LoginAlert>
          <p>{detail || t(locale, "login.sessionExpired")}</p>
        </LoginAlert>
      ) : null}
      {oidcConfigError ? (
        <LoginAlert>
          <p>{detail || t(locale, "login.oidcRedirectUriHint")}</p>
        </LoginAlert>
      ) : null}
      {detail &&
      !accountInactive &&
      !sessionEnded &&
      !signInRejected &&
      !sessionRenew &&
      !sessionExpired &&
      !oidcConfigError ? (
        <LoginAlert>
          <p>{detail}</p>
        </LoginAlert>
      ) : null}
    </div>
  );
}
