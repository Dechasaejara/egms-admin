import { createProductAction } from "@/lib/actions/products";
import type { Organization, ReferenceItem, UnitOfMeasure } from "@/lib/api/types";
import { BilingualField, geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function CreateProductForm({
  locale,
  organizations,
  categories,
  units,
  modal = false,
}: {
  locale: Locale;
  organizations: QueryResult<Organization[]>;
  categories: ReferenceItem[];
  units: UnitOfMeasure[];
  modal?: boolean;
}) {
  return (
    <MutationForm
      action={createProductAction}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-panel page-form-grid"}
      validateKey="product"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <DropdownField
        label={t(locale, "common.organization")}
        locale={locale}
        name="organizationId"
        required
        placeholder={t(locale, "common.selectOrganization")}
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
      <div className={modal ? "sm:col-span-2" : "page-form-grid-span-2"}>
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </div>
      <div className={modal ? "sm:col-span-2" : "page-form-grid-span-2"}>
        <BilingualField
          locale={locale}
          enName="brandNameEn"
          amName="brandNameAm"
          kind="brand"
        />
      </div>
      <DropdownField
        label={t(locale, "catalog.goodsCategory")}
        locale={locale}
        name="goodsCategoryId"
        required
        placeholder={t(locale, "common.selectCategory")}
        options={categories.map((category) => ({
          value: category.id,
          label: geoLabel(category, locale),
        }))}
      />
      <DropdownField
        label={t(locale, "catalog.primaryUnit")}
        locale={locale}
        name="primaryUnitId"
        required
        placeholder={t(locale, "common.selectUnit")}
        options={units.map((unit) => ({
          value: unit.id,
          label: `${geoLabel(unit, locale)}${unit.symbol ? ` (${unit.symbol})` : ""}`,
        }))}
      />
      <SubmitButton
        locale={locale}
        className={
          modal
            ? "col-span-full w-full sm:ml-auto sm:w-auto"
            : "page-form-grid-span-2 w-full sm:w-fit"
        }
      >
        {t(locale, "catalog.register")}
      </SubmitButton>
    </MutationForm>
  );
}
