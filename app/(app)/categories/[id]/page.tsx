import { updateReferenceAction } from "@/lib/actions/admin";
import { getAdminReference, listAdminReference } from "@/lib/api/admin";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSection, PageStat, PageStatGrid } from "@/components/ui/PageSection";
import { PageFailure } from "@/components/ui/QueryState";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryRecord } from "@/lib/query";

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { id } = await params;
  const [category, categories] = await Promise.all([
    queryRecord((token) => getAdminReference(token, "goods-categories", id)),
    query((token) => listAdminReference(token, "goods-categories")),
  ]);
  if (!category.ok) {
    return <PageFailure locale={locale} error={category.error} />;
  }

  const parent =
    category.data.parentId && categories.ok
      ? categories.data.find((item) => item.id === category.data.parentId)
      : undefined;

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={category.data.nameEn || category.data.name}
        titleAm={category.data.nameAm || category.data.nativeName}
        status={category.data.status}
        meta={<span className="font-mono">{category.data.code}</span>}
      />
      <PageSection>
        <PageStatGrid>
          <PageStat
            label={t(locale, "reference.parent")}
            value={
              parent
                ? geoLabel(
                    {
                      nameEn: parent.nameEn || parent.name || parent.code,
                      nameAm: parent.nameAm || parent.nativeName,
                    },
                    locale,
                  )
                : "—"
            }
          />
          <PageStat
            label={t(locale, "reference.exciseable")}
            value={category.data.isExciseable ? t(locale, "reference.exciseable") : "—"}
          />
          <PageStat
            label={t(locale, "reference.effectiveFrom")}
            value={formatDate(category.data.effectiveFrom)}
          />
          <PageStat
            label={t(locale, "reference.effectiveTo")}
            value={formatDate(category.data.effectiveTo)}
          />
        </PageStatGrid>
      </PageSection>
      <PageSection>
        <MutationForm
          action={updateReferenceAction.bind(null, "goods-categories", id)}
          locale={locale}
          className="page-form-grid"
        >
          <div className="page-form-grid-span-2">
            <BilingualField
              locale={locale}
              enName="nameEn"
              amName="nameAm"
              enDefault={category.data.nameEn || category.data.name}
              amDefault={category.data.nameAm || category.data.nativeName}
            />
          </div>
          <Field label={t(locale, "common.descriptionEn")}>
            <input
              className="field"
              name="descriptionEn"
              defaultValue={category.data.descriptionEn ?? ""}
            />
          </Field>
          <Field label={t(locale, "common.descriptionAm")}>
            <input
              className="field"
              name="descriptionAm"
              defaultValue={category.data.descriptionAm ?? ""}
            />
          </Field>
          <Field label={t(locale, "common.status")}>
            <select className="field" name="status" defaultValue={category.data.status ?? "ACTIVE"}>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </Field>
          <Field label={t(locale, "reference.effectiveFrom")}>
            <input
              className="field"
              type="datetime-local"
              name="effectiveFrom"
              defaultValue={
                category.data.effectiveFrom
                  ? category.data.effectiveFrom.slice(0, 16)
                  : undefined
              }
            />
          </Field>
          <Field label={t(locale, "reference.effectiveTo")}>
            <input
              className="field"
              type="datetime-local"
              name="effectiveTo"
              defaultValue={
                category.data.effectiveTo ? category.data.effectiveTo.slice(0, 16) : undefined
              }
            />
          </Field>
          <SubmitButton locale={locale} className="btn btn-primary page-form-grid-span-2 w-full sm:w-fit">
            {t(locale, "common.save")}
          </SubmitButton>
        </MutationForm>
      </PageSection>
    </>
  );
}
