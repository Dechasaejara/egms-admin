import { LoginForm } from "@/components/forms/LoginForm";
import { AppLogo } from "@/components/ui/AppLogo";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export default async function LoginPage() {
  const locale = await getLocale();
  const product = t(locale, "app.product");
  const name = t(locale, "app.name");

  return (
    <div className="login-shell">
      <div className="login-visual">
        <AppLogo alt={name} size="hero" priority className="login-visual-logo" />
        <div className="login-visual-copy">
          <p className="login-visual-product">{product}</p>
          <p className="login-visual-title">{name}</p>
        </div>
      </div>

      <div className="login-panel">
        <div className="login-panel-inner">
          <div className="login-panel-brand lg:hidden">
            <AppLogo alt={name} size="md" priority />
            <div className="min-w-0">
              <p className="login-visual-product">{product}</p>
              <p className="login-visual-title">{name}</p>
            </div>
          </div>

          <div className="card p-6 sm:p-8">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              {t(locale, "login.title")}
            </h1>
            <p className="mt-1 mb-6 text-sm text-ink-soft">
              {t(locale, "login.body")}
            </p>
            <LoginForm locale={locale} />
          </div>
        </div>
      </div>
    </div>
  );
}
