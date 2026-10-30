import { registerPrinterAction } from "@/lib/actions/operations";
import type { Facility } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function RegisterPrinterForm({
  locale,
  facilities,
  modal = true,
}: {
  locale: Locale;
  facilities: Facility[];
  modal?: boolean;
}) {
  return (
    <MutationForm
      action={registerPrinterAction}
      locale={locale}
      refreshOnSettle
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-panel page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <DropdownField
        locale={locale}
        label={t(locale, "common.facility")}
        name="facilityId"
        required
        options={facilities.map((facility) => ({
          value: facility.id,
          label: facility.nameEn,
          searchText: `${facility.nameEn} ${facility.nameAm ?? ""}`,
        }))}
      />
      <Field label={t(locale, "ops.deviceCode")}>
        <input className="field font-mono" name="deviceCode" required autoComplete="off" />
      </Field>
      <DropdownField
        locale={locale}
        label={t(locale, "ops.printerClass")}
        name="printerClass"
        required
        options={[
          { value: "LINE", label: "LINE" },
          { value: "HANDHELD", label: "HANDHELD" },
        ]}
      />
      <SubmitButton locale={locale} className="w-full sm:col-span-2 sm:ml-auto sm:w-auto">
        {t(locale, "ops.registerPrinter")}
      </SubmitButton>
    </MutationForm>
  );
}
