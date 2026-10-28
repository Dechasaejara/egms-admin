import Link from "next/link";
import { AppLogo } from "@/components/ui/AppLogo";
import { getOidcIssuer } from "@/lib/auth/oidc-config";
import { t, type Locale } from "@/lib/i18n";

export function GatewayUnreachableScreen({
  locale,
  apiBaseUrl,
  routesMissing = false,
}: {
  locale: Locale;
  apiBaseUrl: string;
  routesMissing?: boolean;
}) {
  const name = t(locale, "app.name");

  return (
    <div className="login-shell login-shell-minimal">
      <div className="login-panel">
        <div className="login-panel-inner">
          <div className="login-form-card">
            <div className="login-form-card-body">
              <div className="login-panel-brand mb-4">
                <AppLogo alt={name} size="md" />
              </div>
              <header className="login-form-head">
                <h1 className="login-form-title">
                  {t(locale, "connection.gatewayUnreachableTitle")}
                </h1>
                <p className="login-auth-local-hint">
                  {t(locale, "connection.gatewayUnreachableBody", {
                    issuer: getOidcIssuer(),
                    url: apiBaseUrl,
                  })}
                </p>
              </header>
              <p className="login-auth-local-hint mt-4">
                {t(
                  locale,
                  routesMissing
                    ? "connection.gatewayEgmsRoutesMissingHint"
                    : "connection.gatewayUnreachableHint",
                )}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/" className="btn btn-primary">
                  {t(locale, "connection.gatewayRetry")}
                </Link>
                <Link href="/login" className="btn btn-secondary">
                  {t(locale, "common.signIn")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
