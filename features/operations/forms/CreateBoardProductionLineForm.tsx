import { createBoardProductionLineAction } from "@/lib/actions/production-lines";
import type { Facility } from "@/lib/api/types";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextArea, TextField } from "@/components/ui/TextField";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function CreateBoardProductionLineForm({
  locale,
  facilities,
  modal = true,
}: {
  locale: Locale;
  facilities: Facility[];
  modal?: boolean;
}) {
  return (
    <MutationForm action={createBoardProductionLineAction} locale={locale}>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridRow>
          <DropdownField
            locale={locale}
            label={t(locale, "common.facility")}
            name="facilityId"
            required
            options={facilities.map((facility) => ({
              value: facility.id,
              label: localizedLabel(locale, facility.nameEn, facility.nameAm),
            }))}
          />
        </FormGridRow>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "productionLines.lineCode")}
            name="lineCode"
            pattern="[A-Za-z0-9_-]+"
            required
            className="font-mono"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField label={t(locale, "common.name")} name="name" required />
        </FormGridItem>
        <FormGridRow>
          <TextArea
            label={t(locale, "common.description")}
            name="description"
          />
        </FormGridRow>
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale}>
            {t(locale, "productionLines.add")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
