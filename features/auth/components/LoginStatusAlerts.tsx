import { LoginAlert } from "@/features/auth/components/LoginAlert";
import { t, type Locale } from "@/lib/i18n";

type Props = {
  locale: Locale;
  signInRejected: boolean;
  accountInactive?: boolean;
  /** @deprecated Session expiry is silent — login button only. */
  sessionEnded?: boolean;
  /** @deprecated Session expiry is silent — login button only. */
  sessionExpired?: boolean;
  /** @deprecated Soft renew failure is silent — login button only. */
  sessionRenew?: boolean;
  oidcConfigError: boolean;
  /** Shown only for actionable errors (rejected / inactive / config). */
  errorDescription?: string;
};

/**
 * Actionable login alerts only. Session expired / renew / ended stay quiet —
 * the sign-in button is enough.
 */
export function LoginStatusAlerts({
  locale,
  signInRejected,
  accountInactive = false,
  oidcConfigError,
  errorDescription,
}: Props) {
  const detail = errorDescription?.trim() || undefined;
  const hasAlert = signInRejected || accountInactive || oidcConfigError;
  if (!hasAlert) return null;

  return (
    <div className="login-alerts" aria-live="polite">
      {accountInactive ? (
        <LoginAlert>
          <p>{detail || t(locale, "login.accountInactive")}</p>
        </LoginAlert>
      ) : null}
      {signInRejected && !accountInactive ? (
        <LoginAlert>
          <p>{detail || t(locale, "login.signInRejected")}</p>
        </LoginAlert>
      ) : null}
      {oidcConfigError ? (
        <LoginAlert>
          <p>{detail || t(locale, "login.oidcRedirectUriHint")}</p>
        </LoginAlert>
      ) : null}
    </div>
  );
}
