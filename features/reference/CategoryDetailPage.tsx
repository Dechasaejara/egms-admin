import "server-only";

import Link from "next/link";

import type { AdminReferenceRow, AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  findCategoryForFeature,
  listCategoriesForFeature,
} from "@/features/reference/api";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
} from "@dechasaejara/react";
import { BilingualName, geoLabel } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { formatDate, localizedLabel, titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord, type FeatureResult } from "@/lib/query";
import { normalizeStatus } from "@/features/workflows/workflow";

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
  const title =
    locale === "am"
      ? item.nameAm || item.nativeName || item.nameEn || item.name
      : item.nameEn || item.name || item.nameAm || item.nativeName;
  const entityCode = item.code ?? categoryId.slice(0, 8);
  const active = normalizeStatus(item.status) === "ACTIVE";

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/categories"
        parentLabel={t(locale, "nav.categories")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="ref"
        ariaLabel={t(locale, "common.entitySummary")}
        title={
          <BilingualName
            en={item.nameEn || item.name}
            am={item.nameAm || item.nativeName}
            locale={locale}
          />
        }
        subtitle={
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
        verified={active}
        verifiedLabel={t(locale, "common.verified")}
        status={item.status}
        meta={[
          {
            id: "code",
            label: t(locale, "common.code"),
            value: item.code,
            icon: "uid",
            mono: true,
          },
          {
            id: "parent",
            label: t(locale, "reference.parent"),
            value: parent
              ? geoLabel(
                  {
                    nameEn: parent.nameEn || parent.name || parent.code,
                    nameAm: parent.nameAm || parent.nativeName,
                  },
                  locale,
                )
              : undefined,
            icon: "ref",
          },
          {
            id: "exciseable",
            label: t(locale, "reference.exciseable"),
            value: item.isExciseable
              ? t(locale, "reference.exciseable")
              : "—",
            icon: "percent",
          },
          {
            id: "effective",
            label: t(locale, "reference.effectiveFrom"),
            value: formatDate(item.effectiveFrom, locale),
            icon: "calendar",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="category-overview"
            title={t(locale, "categories.overviewTitle")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "categories.overviewTitle")}
                  description={t(locale, "categories.overviewHint")}
                  icon="ref"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="ref"
                      label={t(locale, "common.name")}
                      value={
                        <BilingualName
                          en={item.nameEn || item.name}
                          am={item.nameAm || item.nativeName}
                          locale={locale}
                        />
                      }
                    />
                    <DetailField
                      icon="uid"
                      label={t(locale, "common.code")}
                      value={item.code}
                      mono
                    />
                    <DetailField
                      icon="ref"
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
                      icon="percent"
                      label={t(locale, "reference.exciseable")}
                      value={
                        item.isExciseable
                          ? t(locale, "reference.exciseable")
                          : undefined
                      }
                    />
                    <DetailField
                      icon="calendar"
                      label={t(locale, "reference.effectiveFrom")}
                      value={formatDate(item.effectiveFrom, locale)}
                    />
                    <DetailField
                      icon="calendar"
                      label={t(locale, "reference.effectiveTo")}
                      value={formatDate(item.effectiveTo, locale)}
                    />
                    <DetailField
                      icon="audit"
                      label={t(locale, "common.description")}
                      value={localizedLabel(
                        locale,
                        item.descriptionEn,
                        item.descriptionAm,
                      )}
                    />
                  </DetailFieldGrid>
                </DetailOverviewCard>
              }
              lifecycle={
                <DetailLifecyclePanel
                  locale={locale}
                  title={t(locale, "common.lifecycleHint")}
                  description={t(locale, "categories.overviewHint")}
                  steps={[
                    {
                      id: "effective-from",
                      label: t(locale, "reference.effectiveFrom"),
                      at: item.effectiveFrom,
                    },
                    {
                      id: "effective-to",
                      label: t(locale, "reference.effectiveTo"),
                      at: item.effectiveTo,
                    },
                  ]}
                  status={item.status}
                  statusMessage={
                    <>
                      {t(locale, "categories.statusCurrently")}{" "}
                      <strong>{titleCase(item.status ?? "")}</strong>
                    </>
                  }
                />
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}
