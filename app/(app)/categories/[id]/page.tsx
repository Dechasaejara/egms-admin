import { getAdminReference, listAdminReference } from "@/lib/api/admin";
import { BilingualName, geoLabel } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
  DetailSummary,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageStat } from "@/components/ui/PageSection";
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

      <DetailSummary>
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
          value={item.isExciseable ? t(locale, "reference.exciseable") : "—"}
        />
        <PageStat
          label={t(locale, "reference.effectiveFrom")}
          value={formatDate(item.effectiveFrom)}
        />
        <PageStat
          label={t(locale, "reference.effectiveTo")}
          value={formatDate(item.effectiveTo)}
        />
      </DetailSummary>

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
              <DetailField label={t(locale, "common.descriptionEn")} value={item.descriptionEn} />
              <DetailField label={t(locale, "common.descriptionAm")} value={item.descriptionAm} />
              <DetailField label={t(locale, "common.code")} value={item.code} mono />
            </DetailFieldGrid>
          </DetailPanel>
        }
      />
    </>
  );
}
