import { Field } from "@/components/ui/Bilingual";
import { FORM_GRID_FULL_CLASS, FormGridItem } from "@/components/ui/FormGrid";
import type { OpsDotcodeValue } from "@/features/system-config/system-config";
import { t, type Locale } from "@/lib/i18n";

/** Wave 9 — one switch for printed QR mode; show both length outcomes (no second picker). */
export function OpsDotcodeFields({
  locale,
  value,
}: {
  locale: Locale;
  value?: OpsDotcodeValue;
}) {
  const fullRow = FORM_GRID_FULL_CLASS;
  const offlineOn = value?.offlineQrVerify === true;

  return (
    <>
      <FormGridItem span={6}>
        <Field label={t(locale, "admin.syncGenerateCap")}>
          <input
            className="field"
            name="syncGenerateCap"
            type="number"
            min={1}
            max={5000}
            step={1}
            defaultValue={value?.syncGenerateCap ?? 500}
            required
          />
        </Field>
      </FormGridItem>
      <div className={fullRow}>
        <label className="flex min-h-[var(--touch)] items-start gap-3">
          <input
            type="checkbox"
            name="offlineQrVerify"
            className="mt-1"
            defaultChecked={offlineOn}
          />
          <span>
            <span className="block text-sm font-medium">
              {t(locale, "admin.offlineQrVerify")}
            </span>
            <span className="block text-xs text-muted">
              {t(locale, "admin.offlineQrVerifyHint")}
            </span>
          </span>
        </label>
        <ul className="mt-3 grid gap-2 text-xs text-muted">
          <li className="rounded-[var(--radius-card)] border border-hairline bg-surface-muted px-3 py-2">
            <span className="font-semibold text-ink">{t(locale, "admin.offlineQrVerifyOffLabel")}</span>
            <span className="mt-0.5 block">{t(locale, "admin.offlineQrVerifyOffBody")}</span>
          </li>
          <li className="rounded-[var(--radius-card)] border border-hairline bg-surface-muted px-3 py-2">
            <span className="font-semibold text-ink">{t(locale, "admin.offlineQrVerifyOnLabel")}</span>
            <span className="mt-0.5 block">{t(locale, "admin.offlineQrVerifyOnBody")}</span>
          </li>
        </ul>
      </div>
    </>
  );
}
