import { createProductAction } from "@/lib/actions/products";
import { getGoodsCategories, getUnitsOfMeasure } from "@/lib/api/reference";
import { listOrganizations } from "@/lib/api/organizations";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function NewProductPage() {
  const locale = await getLocale();
  const [categories, units, organizations] = await Promise.all([
    query((token) => getGoodsCategories(token)),
    query((token) => getUnitsOfMeasure(token)),
    query((token) => listOrganizations(token)),
  ]);
  if (!categories.ok) {
    return <PageFailure locale={locale} error={categories.error} />;
  }
  if (!units.ok) {
    return <PageFailure locale={locale} error={units.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "catalog.register")}
        description={t(locale, "catalog.platformDescription")}
      />
      <MutationForm action={createProductAction} locale={locale} className="page-panel page-form-grid">
        <Field label={t(locale, "common.organization")}>
          <select className="field" name="organizationId" required>
            <option value="">{t(locale, "common.selectOrganization")}</option>
            {organizations.ok
              ? organizations.data.map((org) => (
                  <option key={org.id} value={org.id}>
                    {geoLabel(
                      { nameEn: org.legalNameEn, nameAm: org.legalNameAm },
                      locale,
                    )}
                  </option>
                ))
              : null}
          </select>
        </Field>
        <div className="page-form-grid-span-2">
          <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
        </div>
        <div className="page-form-grid-span-2">
          <BilingualField locale={locale} enName="brandNameEn" amName="brandNameAm" kind="brand" />
        </div>
        <Field label={t(locale, "catalog.goodsCategory")}>
          <select className="field" name="goodsCategoryId" required>
            <option value="">{t(locale, "common.selectCategory")}</option>
            {categories.data.map((category) => (
              <option key={category.id} value={category.id}>
                {geoLabel(category, locale)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t(locale, "catalog.primaryUnit")}>
          <select className="field" name="primaryUnitId" required>
            <option value="">{t(locale, "common.selectUnit")}</option>
            {units.data.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {geoLabel(unit, locale)} {unit.symbol ? `(${unit.symbol})` : ""}
              </option>
            ))}
          </select>
        </Field>
        <SubmitButton locale={locale} className="page-form-grid-span-2 w-full sm:w-fit">
          {t(locale, "catalog.register")}
        </SubmitButton>
      </MutationForm>
    </>
  );
}
