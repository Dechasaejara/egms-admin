import type { ReactNode } from "react";
import Image from "next/image";
import { LoginChrome } from "@/features/auth/components/LoginChrome";
import { t, type Locale } from "@/lib/i18n";

export function LoginPanelFrame({
  locale,
  children,
  pageHeading,
  showTagline = true,
}: {
  locale: Locale;
  children: ReactNode;
  pageHeading?: ReactNode;
  showTagline?: boolean;
}) {
  const product = t(locale, "app.product");
  const ministry = t(locale, "login.ministryEyebrow");
  const republic = t(locale, "login.republic");
  const brandTitle = `${product} — ${ministry} — ${republic}`;

  return (
    <div className="login-shell login-shell--stitch">
      <div className="login-backdrop" aria-hidden>
        <Image
          src="/images/egms-login-backdrop.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="login-backdrop-image"
        />
      </div>
      <div className="login-scrim" aria-hidden />

      <LoginChrome locale={locale} />

      <main className="login-stage" id="login-main">
        <section
          className="login-sso-card"
          aria-label={t(locale, "login.ssoCardLabel")}
        >
          {pageHeading ?? <h1 className="sr-only">{brandTitle}</h1>}
          {children}
          {showTagline ? (
            <p className="login-sso-tagline">{t(locale, "login.tagline")}</p>
          ) : null}
        </section>
      </main>

      <footer className="login-footer">
        {t(locale, "login.copyright")}
      </footer>
    </div>
  );
}
