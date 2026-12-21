import { LoginDesignStyleSelect } from "@/features/auth/components/LoginDesignStyleSelect";
import { LoginLanguageSelect } from "@/features/auth/components/LoginLanguageSelect";
import { LoginThemeToggle } from "@/features/auth/components/LoginThemeToggle";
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
