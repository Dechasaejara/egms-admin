import { AppLogo } from "@/components/ui/AppLogo";
import { t, type Locale } from "@/lib/i18n";

export function LoginMobileBrand({ locale, name }: { locale: Locale; name: string }) {
  return (
    <div className="login-card-brand login-card-brand-mobile">
      <AppLogo alt={name} size="md" className="login-card-logo" priority />
      <div className="min-w-0">
        <p className="login-mobile-title">{name}</p>
        <p className="login-mobile-sub">{t(locale, "app.product")}</p>
      </div>
    </div>
  );
}
