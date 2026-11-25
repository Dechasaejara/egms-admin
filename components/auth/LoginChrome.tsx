import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { t, type Locale } from "@/lib/i18n";

/** Top chrome on the sign-in panel — language only (no app session yet). */
export function LoginChrome({ locale }: { locale: Locale }) {
  return (
    <header className="login-chrome">
      <div className="login-chrome-inner">
        <p className="login-chrome-eyebrow">{t(locale, "app.product")}</p>
        <LocaleSwitcher locale={locale} languages={[]} />
      </div>
    </header>
  );
}