import { createProductAction } from "@/features/catalog/actions";
import type { Organization, ReferenceItem, UnitOfMeasure } from "@/lib/api/types";
import { BilingualField, geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
  modalFormShellClass,
} from "@/components/ui/FormGrid";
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
      className={modalFormShellClass(modal, !modal)}
      validateKey="product"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridRow>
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
        </FormGridRow>
        <FormGridRow>
          <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
        </FormGridRow>
        <FormGridRow>
          <BilingualField
            locale={locale}
            enName="brandNameEn"
            amName="brandNameAm"
            kind="brand"
          />
        </FormGridRow>
        <FormGridItem span={6}>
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
        </FormGridItem>
        <FormGridItem span={6}>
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
        </FormGridItem>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
            {t(locale, "catalog.register")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
