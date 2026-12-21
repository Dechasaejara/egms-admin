import { listAdminReference } from "@/lib/api/admin";
import { findAdminReferenceRow } from "@/lib/reference-lookup";
import { BilingualName, geoLabel } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { formatDate, localizedLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ReferenceCategoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
      const [category, categories] = await Promise.all([
    queryRecord((token) => findAdminReferenceRow(token, "goods-categories", id)),
    query((token) => listAdminReference(token, "goods-categories")),
  ]);
  if (!category.ok) {
    return <PageFailure locale={locale} error={category.error} />;
  }

  const item = category.data;
  const parent =
    item.parentId && categories.ok
      ? categories.data.find((row) => row.id === item.parentId)
      : undefined;

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={item.nameEn || item.name}
        titleAm={item.nameAm || item.nativeName}
        status={item.status}
        meta={<span className="font-mono">{item.code}</span>}
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "common.name")}
                value={
                  <BilingualName
                    en={item.nameEn || item.name}
                    am={item.nameAm || item.nativeName}
                    locale={locale}
                  />
                }
              />
              <DetailField label={t(locale, "common.code")} value={item.code} mono />
              <DetailField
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
                    : undefined
                }
              />
              <DetailField
                label={t(locale, "reference.exciseable")}
                value={item.isExciseable ? t(locale, "reference.exciseable") : undefined}
              />
              <DetailField
                label={t(locale, "reference.effectiveFrom")}
                value={formatDate(item.effectiveFrom, locale)}
              />
              <DetailField
                label={t(locale, "reference.effectiveTo")}
                value={formatDate(item.effectiveTo, locale)}
              />
              <DetailField
                label={t(locale, "common.description")}
                value={localizedLabel(locale, item.descriptionEn, item.descriptionAm)}
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
      />
    </>
  );
}
