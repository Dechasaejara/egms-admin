import type { ReactNode } from "react";
import { LoginChrome } from "@/components/auth/LoginChrome";
import { AppLogo } from "@/components/ui/AppLogo";
import { t, type Locale } from "@/lib/i18n";

/** Minimal centered glass login shell (Gemini reference). */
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
    <div className="login-shell login-shell--minimal">
      <div className="login-atmosphere" aria-hidden>
        <span className="login-atmosphere-orb login-atmosphere-orb--a" />
        <span className="login-atmosphere-orb login-atmosphere-orb--b" />
        <span className="login-atmosphere-wave" />
      </div>

      <LoginChrome locale={locale} />

      <div className="login-stage">
        <div className="login-glass-card">
          <main className="login-glass-card-body" id="login-main">
            <div className="login-glass-brand">
              <AppLogo
                alt={name}
                size="lg"
                priority
                className="login-glass-logo"
              />
              <p className="login-glass-eyebrow">
                {t(locale, "login.ministryEyebrow")}
              </p>
              <h1 className="login-glass-title">
                {t(locale, "login.panelTitle")}
              </h1>
            </div>

            {children}

            <p className="login-glass-values">
              {t(locale, "login.visualFooter")}
            </p>
          </main>

          <footer className="login-glass-footer">
            {t(locale, "app.footerNotice", { year, product })}
          </footer>
        </div>
      </div>
    </div>
  );
}
