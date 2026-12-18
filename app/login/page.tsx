import { AuthLoginPanel } from "@/components/auth/AuthLoginPanel";
import { LoginPanelFrame } from "@/components/auth/LoginPanelFrame";
import { LoginStatusAlerts } from "@/components/auth/LoginStatusAlerts";
import { getAuthMode, isLocalLoginEnabled, isOidcPrimary } from "@/lib/auth/mode";
import { safeRedirectPath } from "@/lib/auth/access-token";
import { sanitizeLoginErrorDetail } from "@/lib/auth/session-refresh-policy";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string;
    reset?: string;
    signed_out?: string;
    error?: string;
    error_description?: string;
  }>;
}) {
  const locale = await getLocale();
  const {
    next,
    reset,
    signed_out: signedOut,
    error,
    error_description: errorDescriptionRaw,
  } = await searchParams;
  const signInRejected = error === "sign_in_rejected";
  const accountInactive = error === "account_inactive";
  const oidcConfigError = error === "invalid_redirect_uri" || error === "invalid_request";
  const showActionableAlert = signInRejected || accountInactive || oidcConfigError;
  const errorDescription = showActionableAlert
    ? sanitizeLoginErrorDetail(errorDescriptionRaw)
    : undefined;
  void getAuthMode();
  const oidcPrimary = isOidcPrimary();
  const localLoginEnabled = isLocalLoginEnabled();
  const name = t(locale, "app.name");

  return (
    <LoginPanelFrame locale={locale} name={name}>
      <LoginStatusAlerts
        locale={locale}
        signInRejected={signInRejected}
        accountInactive={accountInactive}
        oidcConfigError={oidcConfigError}
        errorDescription={errorDescription}
      />

      <AuthLoginPanel
        locale={locale}
        nextPath={safeRedirectPath(next)}
        oidcPrimary={oidcPrimary}
        localLoginEnabled={localLoginEnabled}
        skipOidcResume={reset === "1" || signedOut === "1"}
      />
    </LoginPanelFrame>
  );
}
