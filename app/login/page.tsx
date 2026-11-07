import { LoginVisualPanel } from "@/components/auth/LoginVisualPanel";
import { AuthLoginPanel } from "@/components/auth/AuthLoginPanel";
import { getAuthMode, isLocalLoginEnabled, isOidcPrimary } from "@/lib/auth/mode";
import {
  getOidcClientId,
  getOidcRegisteredRedirectUris,
  getOidcRedirectUrl,
} from "@/lib/auth/oidc-config";
import { safeRedirectPath } from "@/lib/auth-refresh";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string;
    reset?: string;
    error?: string;
    error_description?: string;
  }>;
}) {
  const locale = await getLocale();
  const { next, reset, error, error_description: errorDescription } = await searchParams;
  const adminPortalOnly = error === "admin_portal_only";
  const oidcClientId = getOidcClientId();
  const oidcRedirectUri = getOidcRedirectUrl();
  const oidcWebOrigin =
    process.env.NEXT_PUBLIC_APP_ORIGIN?.trim().replace(/\/$/, "") ||
    oidcRedirectUri.replace(/\/callback$/, "");
  const oidcRedirectUris = getOidcRegisteredRedirectUris().join(", ");
  void getAuthMode();
  const oidcPrimary = isOidcPrimary();
  const localLoginEnabled = isLocalLoginEnabled();
  const product = t(locale, "app.product");
  const name = t(locale, "app.name");
  const year = new Date().getFullYear();

  return (
    <div className="login-shell">
      <LoginVisualPanel locale={locale} name={name} />

      <div className="login-panel">
        <div className="login-panel-inner">
          <div className="login-form-card">
            <div className="login-form-card-body">
              <div className="login-welcome-block">
                <h1 className="login-welcome">{t(locale, "login.welcome")}</h1>
                <p className="login-welcome-lead">{t(locale, "login.welcomeLead")}</p>
                <p className="login-panel-tagline">{t(locale, "login.tagline")}</p>
              </div>

              {error === "invalid_redirect_uri" || error === "invalid_request" ? (
                <div className="login-alert" role="alert">
                  <span className="login-alert-icon" aria-hidden>
                    <svg viewBox="0 0 24 24" fill="none" className="login-alert-svg">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
                      <path
                        d="M12 8v5M12 16h.01"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  <div>
                    <p>{t(locale, "login.oidcRedirectUriHint")}</p>
                    <p className="login-alert-detail">
                      {t(locale, "login.oidcKeycloakRegister", {
                        clientId: oidcClientId,
                        redirectUri: oidcRedirectUris,
                        webOrigin: oidcWebOrigin,
                      })}
                    </p>
                    {errorDescription ? (
                      <p className="login-alert-detail">{errorDescription}</p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {adminPortalOnly ? (
                <div className="login-alert" role="alert">
                  <span className="login-alert-icon" aria-hidden>
                    <svg viewBox="0 0 24 24" fill="none" className="login-alert-svg">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
                      <path
                        d="M12 8v5M12 16h.01"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  <p>{t(locale, "login.adminPortalOnly")}</p>
                </div>
              ) : null}

              {reset === "1" ? (
                <div className="login-alert" role="alert">
                  <span className="login-alert-icon" aria-hidden>
                    <svg viewBox="0 0 24 24" fill="none" className="login-alert-svg">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
                      <path
                        d="M12 8v5M12 16h.01"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  <p>{t(locale, "login.sessionExpired")}</p>
                </div>
              ) : null}

              <AuthLoginPanel
                locale={locale}
                nextPath={safeRedirectPath(next)}
                oidcPrimary={oidcPrimary}
                localLoginEnabled={localLoginEnabled}
                skipOidcResume={reset === "1"}
              />
            </div>
          </div>

          <p className="login-footer">
            {t(locale, "app.footerNotice", { year, product })}
          </p>
        </div>
      </div>
    </div>
  );
}
