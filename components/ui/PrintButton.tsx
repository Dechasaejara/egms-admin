"use client";

import { t, type Locale } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";

export function PrintButton({ locale }: { locale: Locale }) {
  return (
    <Button type="button" variant="ghost" layout="full" onClick={() => window.print()}>
      {t(locale, "inventory.printIssued")}
    </Button>
  );
}
