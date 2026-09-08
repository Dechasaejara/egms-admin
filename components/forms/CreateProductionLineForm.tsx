import { createProductionLineAction } from "@/lib/actions/production-lines";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function CreateProductionLineForm({
  locale,
  facilityId,
  modal = true,
  disabled = false,
}: {
  locale: Locale;
  facilityId: string;
  modal?: boolean;
  disabled?: boolean;
}) {
  return (
    <MutationForm
      action={createProductionLineAction.bind(null, facilityId)}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <Field label={t(locale, "productionLines.lineCode")}>
        <input
          className="field font-mono"
          name="lineCode"
          pattern="[A-Za-z0-9_-]+"
          required
          disabled={disabled}
        />
      </Field>
      <Field label={t(locale, "common.name")}>
        <input className="field" name="name" required disabled={disabled} />
      </Field>
      <div className={modal ? "sm:col-span-2" : "page-form-grid-span-2"}>
        <Field label={t(locale, "common.description")}>
          <textarea className="field min-h-24" name="description" disabled={disabled} />
        </Field>
      </div>
      {disabled ? (
        <p className="text-sm text-ink-soft sm:col-span-2">
          {t(locale, "productionLines.facilityNotActive")}
        </p>
      ) : (
        <SubmitButton
          locale={locale}
          className={
            modal
              ? "col-span-full w-full sm:ml-auto sm:w-auto"
              : "page-form-grid-span-2 w-full sm:w-fit"
          }
        >
          {t(locale, "productionLines.add")}
        </SubmitButton>
      )}
    </MutationForm>
  );
}
