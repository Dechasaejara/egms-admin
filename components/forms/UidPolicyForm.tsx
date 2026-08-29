import { UidComponentsEditor } from "@/components/forms/UidComponentsEditor";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import type { ReferenceItem, UidComponent } from "@/lib/api/types";
import { createUidPolicyAction } from "@/lib/actions/uid";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export type UidPolicyFormValues = {
  code: string;
  nameEn: string;
  nameAm: string;
  template: string;
  priority: number;
  validationRegex: string;
  minLength?: number;
  maxLength?: number;
  markingTypeId: string;
  components?: UidComponent[];
};

export function UidPolicyForm({
  locale,
  values,
  markingTypes,
  modal = false,
}: {
  locale: Locale;
  values: UidPolicyFormValues;
  markingTypes: QueryResult<ReferenceItem[]>;
  modal?: boolean;
}) {
  return (
    <MutationForm
      action={createUidPolicyAction}
      locale={locale}
      className={modal ? "grid gap-5" : "page-panel page-form-grid"}
    >
      <p className={`page-form-group-label ${modal ? "" : "page-form-grid-span-2"}`}>
        {t(locale, "uid.formBasics")}
      </p>
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required defaultValue={values.code} />
      </Field>
      <Field label={t(locale, "common.priority")}>
        <input
          className="field"
          name="priority"
          type="number"
          defaultValue={values.priority}
        />
      </Field>
      <div className={modal ? "col-span-full" : "page-form-grid-span-2"}>
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          enDefault={values.nameEn}
          amDefault={values.nameAm}
          required
        />
      </div>

      <p className={`page-form-group-label ${modal ? "" : "page-form-grid-span-2"}`}>
        {t(locale, "uid.formFormat")}
      </p>
      <Field label={t(locale, "common.template")}>
        <input
          className="field font-mono"
          name="template"
          required
          defaultValue={values.template}
          placeholder="{ORG}{PRODUCT}{SEQ}"
        />
      </Field>
      <Field label={t(locale, "common.validationRegex")}>
        <input
          className="field font-mono"
          name="validationRegex"
          defaultValue={values.validationRegex}
        />
      </Field>
      <Field label={t(locale, "common.minLength")}>
        <input
          className="field"
          name="minLength"
          type="number"
          min={1}
          defaultValue={values.minLength ?? ""}
        />
      </Field>
      <Field label={t(locale, "common.maxLength")}>
        <input
          className="field"
          name="maxLength"
          type="number"
          min={1}
          defaultValue={values.maxLength ?? ""}
        />
      </Field>
      <Field label={t(locale, "common.markingType")}>
        <select className="field" name="markingTypeId" defaultValue={values.markingTypeId}>
          <option value="">{t(locale, "common.all")}</option>
          {markingTypes.ok
            ? markingTypes.data.map((type) => (
                <option key={type.id} value={type.id}>
                  {geoLabel(type, locale)}
                </option>
              ))
            : null}
        </select>
      </Field>

      <p className={`page-form-group-label ${modal ? "" : "page-form-grid-span-2"}`}>
        {t(locale, "uid.formComponents")}
      </p>
      <div className={modal ? "col-span-full" : "page-form-grid-span-2"}>
        <UidComponentsEditor locale={locale} initial={values.components} />
      </div>

      <SubmitButton locale={locale} className={modal ? "" : "page-form-grid-span-2 w-full sm:w-fit"}>
        {t(locale, "uid.create")}
      </SubmitButton>
    </MutationForm>
  );
}
