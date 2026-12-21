import "server-only";

import type { AdminReferenceRow, AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  findCategoryForFeature,
  listCategoriesForFeature,
} from "@/features/reference/api";
import { BilingualName, geoLabel } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { formatDate, localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord, type FeatureResult } from "@/lib/query";

type CategoryDetailModel = {
  item: AdminReferenceRow;
  parent?: AdminReferenceRow;
};

async function loadCategoryDetailModel(
  actor: AuthUser,
  id: string,
): Promise<FeatureResult<CategoryDetailModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const [category, categories] = await Promise.all([
    queryRecord((token) => findCategoryForFeature(token, id)),
    query((token) => listCategoriesForFeature(token)),
  ]);
  if (!category.ok) return { kind: "error", error: category.error };

  const item = category.data;
  const parent =
    item.parentId && categories.ok
      ? categories.data.find((row) => row.id === item.parentId)
      : undefined;

  return { kind: "ok", data: { item, parent } };
}

export async function CategoryDetailPage({
  locale,
  actor,
  categoryId,
}: {
  locale: Locale;
  actor: AuthUser;
  categoryId: string;
}) {
  const model = await loadCategoryDetailModel(actor, categoryId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { item, parent } = model.data;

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
