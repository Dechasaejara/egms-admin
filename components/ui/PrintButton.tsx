"use client";

import { t, type Locale } from "@/lib/i18n";

export function PrintButton({ locale }: { locale: Locale }) {
  return (
    <button type="button" className="btn btn-ghost w-full sm:w-auto" onClick={() => window.print()}>
      {t(locale, "inventory.printIssued")}
    </button>
  );
}
