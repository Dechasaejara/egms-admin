import { LoginVisualPanel } from "@/components/auth/LoginVisualPanel";
import { LoginForm } from "@/components/forms/LoginForm";
import { AppLogo } from "@/components/ui/AppLogo";
import { safeRedirectPath } from "@/lib/auth-refresh";
import { t } from "@/lib/i18n";
import { ThemeSwitcher } from "@/components/layout/ThemeSwitcher";
import { getLocale } from "@/lib/i18n/server";
import { getTheme, getThemeFont, getThemePalette } from "@/lib/theme-server";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string }>;
}) {
  const [locale, theme, palette, font] = await Promise.all([
    getLocale(),
    getTheme(),
    getThemePalette(),
    getThemeFont(),
  ]);
  const { next, reset } = await searchParams;
  const product = t(locale, "app.product");
  const name = t(locale, "app.name");
  const year = new Date().getFullYear();

  return (
    <div className="login-shell">
      <div className="login-theme">
        <ThemeSwitcher locale={locale} theme={theme} palette={palette} font={font} />
      </div>
      <LoginVisualPanel locale={locale} name={name} product={product} />

      <div className="login-panel">
        <div className="login-panel-bg" aria-hidden />
        <div className="login-panel-inner">
          <div className="login-panel-brand lg:hidden">
            <AppLogo alt={name} size="md" priority />
            <div className="min-w-0">
              <p className="login-visual-product">{product}</p>
              <p className="login-mobile-title">{name}</p>
            </div>
          </div>

          <div className="login-form-card">
            <div className="login-form-card-accent" aria-hidden />
            <div className="login-form-card-body">
              <header className="login-form-head">
                <p className="login-form-eyebrow">{product}</p>
                <h1 className="login-form-title">{t(locale, "login.title")}</h1>
                <p className="login-form-lead">{t(locale, "login.body")}</p>
              </header>

              {reset === "1" ? (
                <div className="login-alert" role="alert">
                  <span className="login-alert-icon" aria-hidden>
                    <svg viewBox="0 0 24 24" fill="none" className="login-alert-svg">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
                      <path d="M12 8v5M12 16h.01" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                    </svg>
                  </span>
                  <p>{t(locale, "login.sessionExpired")}</p>
                </div>
              ) : null}

              <LoginForm locale={locale} nextPath={safeRedirectPath(next)} />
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
