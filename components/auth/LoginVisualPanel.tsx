import { AppLogo } from "@/components/ui/AppLogo";
import { t, type Locale } from "@/lib/i18n";

const FEATURES = ["registry", "stamps", "audit"] as const;

function FeatureIcon({ kind }: { kind: (typeof FEATURES)[number] }) {
  if (kind === "registry") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden className="login-feature-svg">
        <path
          d="M4 7h16M4 12h10M4 17h14"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.75" />
      </svg>
    );
  }
  if (kind === "stamps") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden className="login-feature-svg">
        <path
          d="M7 3h10v6H7zM5 9h14v12H5z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path d="M9 13h6M9 17h4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="login-feature-svg">
      <path
        d="M12 3 4 7v6c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V7l-8-4z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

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
                  <FeatureIcon kind={key} />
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
