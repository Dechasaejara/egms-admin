import { LoginDesignStyleSelect } from "@/components/auth/LoginDesignStyleSelect";
import { LoginLanguageSelect } from "@/components/auth/LoginLanguageSelect";
import { LoginThemeToggle } from "@/components/auth/LoginThemeToggle";
import { t, type Locale } from "@/lib/i18n";

/** Top bar: brand + language + design style + theme toggle. */
export function LoginChrome({ locale }: { locale: Locale }) {
  return (
    <header className="login-topbar">
      <div className="login-topbar-brand">
        <span className="login-topbar-product">{t(locale, "app.name")}</span>
        <span className="login-topbar-sep" aria-hidden>
          |
        </span>
        <span className="login-topbar-ministry">
          {t(locale, "login.ministryEyebrow")}
        </span>
      </div>
      <div className="login-topbar-actions">
        <LoginLanguageSelect locale={locale} />
        <LoginDesignStyleSelect locale={locale} />
        <LoginThemeToggle locale={locale} />
      </div>
    </header>
  );
}
