import { updateReferenceAction } from "@/lib/actions/admin";
import type { AdminReferenceRow } from "@/lib/api/types";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";
import { RECORD_STATUSES } from "@/lib/api/types";

const STATUS_OPTIONS = RECORD_STATUSES.map((value) => ({ value, label: value }));

export function EditCategoryForm({
  locale,
  category,
  modal = false,
}: {
  locale: Locale;
  category: AdminReferenceRow;
  modal?: boolean;
}) {
  return (
    <MutationForm
      action={updateReferenceAction.bind(null, "goods-categories", category.id)}
      locale={locale}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.code")}
            value={category.code}
            readOnly
            disabled
            className="font-mono"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <DropdownField
            label={t(locale, "common.status")}
            locale={locale}
            name="status"
            defaultValue={category.status ?? "ACTIVE"}
            options={STATUS_OPTIONS}
          />
        </FormGridItem>
        <FormGridRow>
          <BilingualField
            locale={locale}
            enName="nameEn"
            amName="nameAm"
            enDefault={category.nameEn || category.name}
            amDefault={category.nameAm || category.nativeName}
          />
        </FormGridRow>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.descriptionEn")}
            name="descriptionEn"
            defaultValue={category.descriptionEn ?? ""}
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.descriptionAm")}
            name="descriptionAm"
            defaultValue={category.descriptionAm ?? ""}
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "reference.effectiveFrom")}>
            <DateField
              locale={locale}
              mode="datetime"
              name="effectiveFrom"
              defaultValue={category.effectiveFrom ? category.effectiveFrom.slice(0, 16) : undefined}
            />
          </Field>
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "reference.effectiveTo")}>
            <DateField
              locale={locale}
              mode="datetime"
              name="effectiveTo"
              defaultValue={category.effectiveTo ? category.effectiveTo.slice(0, 16) : undefined}
            />
          </Field>
        </FormGridItem>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
            {t(locale, "common.update")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
