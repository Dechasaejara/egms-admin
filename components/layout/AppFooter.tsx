"use client";

import { t, type Locale } from "@/lib/i18n";

export function AppFooter({ locale }: { locale: Locale }) {
  const year = new Date().getFullYear();
  const product = t(locale, "app.product");

  return (
    <footer className="app-footer">
      <div className="app-chrome-bar">
        <p className="app-footer-copy">
          {t(locale, "app.footerNotice", { year: String(year), product })}
        </p>
      </div>
    </footer>
  );
}
