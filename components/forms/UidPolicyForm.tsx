import { UidComponentsEditor } from "@/components/forms/UidComponentsEditor";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SectionFailure } from "@/components/ui/QueryState";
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
  lockOrganization,
  organizations,
  products,
  markingTypes,
}: {
  locale: Locale;
  values: UidPolicyFormValues;
  lockOrganization?: boolean;
  organizations: QueryResult<Organization[]>;
  products: QueryResult<Product[]>;
  markingTypes: QueryResult<ReferenceItem[]>;
}) {
  return (
    <MutationForm action={createUidPolicyAction} locale={locale} className="card space-y-4 p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t(locale, "common.code")}>
          <input className="field font-mono" name="code" required defaultValue={values.code} />
        </Field>
        <Field label={t(locale, "common.template")}>
          <input
            className="field font-mono"
            name="template"
            required
            defaultValue={values.template}
          />
        </Field>
        <Field label={t(locale, "common.priority")}>
          <input
            className="field"
            name="priority"
            type="number"
            defaultValue={values.priority}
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
      </div>
      <BilingualField
        locale={locale}
        enName="nameEn"
        amName="nameAm"
        enDefault={values.nameEn}
        amDefault={values.nameAm}
        required
      />
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">
        {t(locale, "common.optionalMatcher")}
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t(locale, "common.organization")}>
          {lockOrganization ? (
            <input type="hidden" name="organizationId" value={values.organizationId} />
          ) : null}
          <select
            className="field"
            name={lockOrganization ? undefined : "organizationId"}
            defaultValue={values.organizationId}
            disabled={lockOrganization}
          >
            <option value="">{t(locale, "common.all")}</option>
            {organizations.ok
              ? organizations.data.map((org) => (
                  <option key={org.id} value={org.id}>
                    {geoLabel({ nameEn: org.legalNameEn, nameAm: org.legalNameAm }, locale)}
                  </option>
                ))
              : null}
          </select>
        </Field>
        <Field label={t(locale, "common.product")}>
          <select className="field" name="productId" defaultValue={values.productId}>
            <option value="">{t(locale, "common.all")}</option>
            {products.ok
              ? products.data.map((product) => (
                  <option key={product.id} value={product.id}>
                    {geoLabel(product, locale)}
                  </option>
                ))
              : null}
          </select>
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
      </div>
      {organizations.ok ? null : <SectionFailure locale={locale} error={organizations.error} />}
      <h2 className="font-semibold">{t(locale, "uid.components")}</h2>
      <UidComponentsEditor locale={locale} initial={values.components} />
      <SubmitButton locale={locale}>{t(locale, "uid.create")}</SubmitButton>
    </MutationForm>
  );
}
