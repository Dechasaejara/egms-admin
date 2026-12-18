"use client";

import { ThemeSettingsPanel } from "@/components/theme/ThemeSettingsPanel";
import { t, type Locale } from "@/lib/i18n";

export function AccountAppearanceSection({ locale }: { locale: Locale }) {
  return (
    <section
      id="appearance"
      className="agency-admin-detail-panel detail-panel account-appearance-panel"
    >
      <div className="agency-admin-detail-panel-head detail-panel-head">
        <div className="agency-admin-detail-panel-heading detail-panel-heading">
          <div className="min-w-0">
            <h2 className="agency-section-title detail-panel-title">
              {t(locale, "common.theme.designStyle")}
            </h2>
            <p className="agency-caption-text agency-admin-detail-panel-desc detail-panel-desc">
              {t(locale, "account.appearanceLead")}
            </p>
          </div>
        </div>
      </div>
      <div className="agency-admin-detail-panel-body detail-panel-body">
        <ThemeSettingsPanel locale={locale} />
      </div>
    </section>
  );
}