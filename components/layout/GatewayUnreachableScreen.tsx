import { AppLogo } from "@/components/ui/AppLogo";
import { ButtonLink } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";

export function GatewayUnreachableScreen({
  locale,
  apiBaseUrl: _apiBaseUrl,
  routesMissing = false,
  signInCheckConflict = false,
  variant = "login",
}: {
  locale: Locale;
  apiBaseUrl: string;
  routesMissing?: boolean;
  signInCheckConflict?: boolean;
  /** `app` — signed-in shell slot (avoid login chrome after OIDC). */
  variant?: "login" | "app";
}) {
  const name = t(locale, "app.name");
  const shellClass =
    variant === "app" ? "route-page route-page-padded" : "login-shell login-shell-minimal";

  return (
    <div className={shellClass}>
      <div className="login-panel">
        <div className="login-panel-inner">
          <div className="login-form-card">
            <div className="login-form-card-body">
              <div className="login-panel-brand mb-4">
                <AppLogo alt={name} size="md" />
              </div>
              <header className="login-form-head">
                <h1 className="login-form-title">
                  {t(
                    locale,
                    signInCheckConflict
                      ? "connection.signInCheckConflictTitle"
                      : "connection.gatewayUnreachableTitle",
                  )}
                </h1>
                <p className="login-auth-local-hint">
                  {signInCheckConflict
                    ? t(locale, "login.signInCheckConflict")
                    : t(locale, "connection.gatewayUnreachableBody")}
                </p>
              </header>
              {!signInCheckConflict ? (
                <p className="login-auth-local-hint mt-4">
                  {t(
                    locale,
                    routesMissing
                      ? "connection.gatewayEgmsRoutesMissingHint"
                      : "connection.gatewayUnreachableHint",
                  )}
                </p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-3">
                <ButtonLink href="/" variant="primary">
                  {t(locale, "connection.gatewayRetry")}
                </ButtonLink>
                {!signInCheckConflict ? (
                  <ButtonLink href="/login" variant="secondary">
                    {t(locale, "common.signIn")}
                  </ButtonLink>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
