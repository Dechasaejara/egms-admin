import { LoginFeatureIcon } from "@/features/auth/components/LoginIcons";
import { AppLogo } from "@/components/ui/AppLogo";
import { t, type Locale } from "@/lib/i18n";

const FEATURES = ["governance", "operators", "platform"] as const;

export function LoginVisualPanel({ locale, name }: { locale: Locale; name: string }) {
  return (
    <aside className="login-visual" aria-label={t(locale, "login.panelTitle")}>
      <div className="login-visual-inner">
        <div className="login-visual-main">
          <AppLogo alt={name} size="hero" priority className="login-visual-logo" />
          <div className="login-visual-copy">
            <p className="login-visual-ministry">{t(locale, "login.ministryEyebrow")}</p>
            <h2 className="login-visual-title">{t(locale, "login.panelTitle")}</h2>
            <p className="login-visual-lead">{t(locale, "login.panelBody")}</p>
          </div>
        </div>

        <div className="login-visual-bottom">
          <ul className="login-feature-list">
            {FEATURES.map((key) => (
              <li key={key} className="login-feature">
                <span className="login-feature-icon">
                  <LoginFeatureIcon kind={key} />
                </span>
                <span className="login-feature-text">
                  <span className="login-feature-label">{t(locale, `login.features.${key}`)}</span>
                  <span className="login-feature-desc">{t(locale, `login.features.${key}Desc`)}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="login-visual-footer">{t(locale, "login.visualFooter")}</p>
        </div>
      </div>
    </aside>
  );
}
