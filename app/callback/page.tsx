import { LoginVisualPanel } from "@/components/auth/LoginVisualPanel";
import { OidcCallbackClient } from "@/components/auth/OidcCallbackClient";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export default async function OidcCallbackPage() {
  const locale = await getLocale();
  const product = t(locale, "app.product");
  const name = t(locale, "app.name");
  const year = new Date().getFullYear();

  return (
    <div className="login-shell">
      <LoginVisualPanel locale={locale} name={name} />
      <div className="login-panel">
        <div className="login-panel-inner">
          <div className="login-form-card">
            <div className="login-form-card-body">
              <OidcCallbackClient locale={locale} />
            </div>
          </div>
          <p className="login-footer">{t(locale, "app.footerNotice", { year, product })}</p>
        </div>
      </div>
    </div>
  );
}
