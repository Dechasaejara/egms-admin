import type { ReactNode } from "react";
import { LoginChrome } from "@/components/auth/LoginChrome";
import { LoginMobileBrand } from "@/components/auth/LoginMobileBrand";
import { LoginVisualPanel } from "@/components/auth/LoginVisualPanel";
import { t, type Locale } from "@/lib/i18n";

/** Shared login / callback shell so completing sign-in stays the same card. */
export function LoginPanelFrame({
  locale,
  name,
  children,
}: {
  locale: Locale;
  name: string;
  children: ReactNode;
}) {
  const product = t(locale, "app.product");
  const year = new Date().getFullYear();

  return (
    <div className="login-shell">
      <LoginVisualPanel locale={locale} name={name} />

      <div className="login-panel">
        <LoginChrome locale={locale} />

        <div className="login-panel-stage">
          <div className="login-panel-inner">
            <div className="login-form-card">
              <main className="login-form-card-body" id="login-main">
                <LoginMobileBrand locale={locale} name={name} />

                <header className="login-hero">
                  <p className="login-form-eyebrow">{t(locale, "login.ministryEyebrow")}</p>
                  <h1 className="login-form-title">{t(locale, "login.title")}</h1>
                  <p className="login-hero-lead">{t(locale, "login.welcomeLead")}</p>
                  <p className="login-panel-tagline">{t(locale, "login.tagline")}</p>
                </header>

                {children}
              </main>
            </div>

            <footer className="login-footer">
              {t(locale, "app.footerNotice", { year, product })}
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
