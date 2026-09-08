import { UidPolicyFormatSection } from "@/components/forms/UidPolicyFormatSection";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import type { Organization, Product, ReferenceItem, UidComponent } from "@/lib/api/types";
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
  organizationId: string;
  productId: string;
  markingTypeId: string;
  components?: UidComponent[];
};

export function UidPolicyForm({
  locale,
  values,
  markingTypes,
  organizations,
  products,
  modal = false,
}: {
  locale: Locale;
  values: UidPolicyFormValues;
  markingTypes: QueryResult<ReferenceItem[]>;
  organizations: QueryResult<Organization[]>;
  products: QueryResult<Product[]>;
  modal?: boolean;
}) {
  return (
    <MutationForm
      action={createUidPolicyAction}
      locale={locale}
      className={modal ? "grid gap-5" : "page-panel page-form-grid"}
      validateKey="uidPolicy"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <p className={`page-form-group-label ${modal ? "" : "page-form-grid-span-2"}`}>
        {t(locale, "uid.formBasics")}
      </p>
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required defaultValue={values.code} />
      </Field>
      <Field label={t(locale, "common.priority")}>
        <input className="field" name="priority" type="number" defaultValue={values.priority} />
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
        {t(locale, "uid.formScoping")}
      </p>
      <DropdownField
        label={t(locale, "common.organization")}
        locale={locale}
        name="organizationId"
        defaultValue={values.organizationId}
        placeholder={t(locale, "common.all")}
        options={
          organizations.ok
            ? organizations.data.map((org) => ({
                value: org.id,
                label: geoLabel(
                  { nameEn: org.legalNameEn, nameAm: org.legalNameAm },
                  locale,
                ),
              }))
            : []
        }
      />
      <DropdownField
        label={t(locale, "common.product")}
        locale={locale}
        name="productId"
        defaultValue={values.productId}
        placeholder={t(locale, "common.all")}
        options={
          products.ok
            ? products.data.map((product) => ({
                value: product.id,
                label: geoLabel(product, locale),
              }))
            : []
        }
      />
      <DropdownField
        label={t(locale, "common.markingType")}
        locale={locale}
        name="markingTypeId"
        defaultValue={values.markingTypeId}
        searchable={false}
        placeholder={t(locale, "common.all")}
        options={
          markingTypes.ok
            ? markingTypes.data.map((type) => ({
                value: type.id,
                label: geoLabel(type, locale),
              }))
            : []
        }
      />

      <UidPolicyFormatSection
        locale={locale}
        modal={modal}
        validationRegex={values.validationRegex}
        minLength={values.minLength}
        maxLength={values.maxLength}
        components={values.components}
      />

      <SubmitButton locale={locale} className={modal ? "" : "page-form-grid-span-2 w-full sm:w-fit"}>        {t(locale, "uid.create")}
      </SubmitButton>
    </MutationForm>
  );
}
