import { t, type Locale } from "@/lib/i18n";

export function RequiredFieldsHint({
  locale,
  message,
}: {
  locale: Locale;
  message?: string;
}) {
  return (
    <p className="text-sm text-ink-soft">
      {message ?? t(locale, "validation.requiredLegend")}
    </p>
  );
}
