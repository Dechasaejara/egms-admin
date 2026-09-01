import { updateReferenceAction } from "@/lib/actions/admin";
import type { AdminReferenceRow } from "@/lib/api/types";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "ACTIVE" },
  { value: "INACTIVE", label: "INACTIVE" },
];

export function EditCategoryForm({
  locale,
  category,
  modal = false,
}: {
  locale: Locale;
  category: AdminReferenceRow;
  modal?: boolean;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <MutationForm
      action={updateReferenceAction.bind(null, "goods-categories", category.id)}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" value={category.code} readOnly disabled />
      </Field>
      <DropdownField
        label={t(locale, "common.status")}
        locale={locale}
        name="status"
        searchable={false}
        clearable={false}
        defaultValue={category.status ?? "ACTIVE"}
        options={STATUS_OPTIONS}
      />
      <div className={span2}>
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          enDefault={category.nameEn || category.name}
          amDefault={category.nameAm || category.nativeName}
        />
      </div>
      <Field label={t(locale, "common.descriptionEn")}>
        <input
          className="field"
          name="descriptionEn"
          defaultValue={category.descriptionEn ?? ""}
        />
      </Field>
      <Field label={t(locale, "common.descriptionAm")}>
        <input
          className="field"
          name="descriptionAm"
          defaultValue={category.descriptionAm ?? ""}
        />
      </Field>
      <Field label={t(locale, "reference.effectiveFrom")}>
        <input
          className="field"
          type="datetime-local"
          name="effectiveFrom"
          defaultValue={
            category.effectiveFrom ? category.effectiveFrom.slice(0, 16) : undefined
          }
        />
      </Field>
      <Field label={t(locale, "reference.effectiveTo")}>
        <input
          className="field"
          type="datetime-local"
          name="effectiveTo"
          defaultValue={
            category.effectiveTo ? category.effectiveTo.slice(0, 16) : undefined
          }
        />
      </Field>
      <SubmitButton
        locale={locale}
        className={
          modal ? "col-span-full w-full sm:ml-auto sm:w-auto" : `${span2} sm:w-fit`
        }
      >
        {t(locale, "common.update")}
      </SubmitButton>
    </MutationForm>
  );
}
