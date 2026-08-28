import { t, type Locale } from "@/lib/i18n";

export function SelectWorkingOrg({ locale }: { locale: Locale }) {
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-lg font-semibold text-ink">
        {t(locale, "app.selectOrgTitle")}
      </h1>
      <p className="mt-2 text-sm text-ink-soft">
        {t(locale, "app.selectOrgBody")}
      </p>
    </div>
  );
}
