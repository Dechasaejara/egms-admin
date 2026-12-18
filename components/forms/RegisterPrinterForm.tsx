import { registerPrinterAction } from "@/lib/actions/operations";
import type { Facility } from "@/lib/api/types";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
  modalFormShellClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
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
      className={modalFormShellClass(modal, !modal)}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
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
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "ops.deviceCode")}
            name="deviceCode"
            required
            autoComplete="off"
            className="font-mono"
          />
        </FormGridItem>
        <FormGridItem span={6}>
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
        </FormGridItem>
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale} className="w-full sm:w-auto">
            {t(locale, "ops.registerPrinter")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
