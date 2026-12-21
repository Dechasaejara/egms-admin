"use client";

import { CaptionText } from "@dechasaejara/react";
import { t, type Locale } from "@/lib/i18n";

export function AppFooter({ locale }: { locale: Locale }) {
  const year = new Date().getFullYear();
  const product = t(locale, "app.product");

  return (
    <footer className="app-footer egms-app-footer">
      <div className="egms-app-footer-bar">
        <CaptionText className="app-footer-copy">
          {t(locale, "app.footerNotice", { year: String(year), product })}
        </CaptionText>
      </div>
    </footer>
  );
}
