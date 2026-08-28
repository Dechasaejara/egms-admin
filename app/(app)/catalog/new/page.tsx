import { createProductAction } from "@/lib/actions/products";
import { getGoodsCategories, getUnitsOfMeasure } from "@/lib/api/reference";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { SelectWorkingOrg } from "@/components/ui/SelectWorkingOrg";
import { requireOrganizationPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function NewProductPage() {
  const locale = await getLocale();
  const scoped = await requireOrganizationPage();
  if (!scoped.ok) return <SelectWorkingOrg locale={locale} />;
  const { organization } = scoped;
  const [categories, units] = await Promise.all([
    query((token) => getGoodsCategories(token)),
    query((token) => getUnitsOfMeasure(token)),
  ]);
  if (!categories.ok) {
    return <PageFailure locale={locale} error={categories.error} />;
  }
  if (!units.ok) {
    return <PageFailure locale={locale} error={units.error} />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t(locale, "catalog.register")} description={organization.legalNameEn} />
      <MutationForm action={createProductAction} locale={locale} className="card space-y-4 p-5 sm:p-6">
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
        <BilingualField locale={locale} enName="brandNameEn" amName="brandNameAm" kind="brand" />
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
        <SubmitButton locale={locale}>{t(locale, "catalog.register")}</SubmitButton>
      </MutationForm>
    </div>
  );
}
