import "server-only";

import Link from "next/link";

import type { AuthUser, ExciseTariff } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { getExciseTariffForFeature } from "@/features/excise-tariffs/api";
import { EditExciseTariffForm } from "@/features/excise-tariffs/forms/ExciseTariffForms";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailOverviewCard,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult } from "@/lib/query";
import { normalizeStatus } from "@/features/workflows/workflow";

async function loadExciseTariffDetailModel(
  actor: AuthUser,
  id: string,
): Promise<FeatureResult<ExciseTariff>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const tariff = await queryRecord((token) => getExciseTariffForFeature(token, id));
  if (!tariff.ok) return { kind: "error", error: tariff.error };
  return { kind: "ok", data: tariff.data };
}

export async function ExciseTariffDetailPage({
  locale,
  actor,
  tariffId,
}: {
  locale: Locale;
  actor: AuthUser;
  tariffId: string;
}) {
  const model = await loadExciseTariffDetailModel(actor, tariffId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const item = model.data;
  const categoryEn = item.goodsCategory?.nameEn ?? item.goodsCategory?.code;
  const categoryAm = item.goodsCategory?.nameAm;
  const title =
    locale === "am"
      ? categoryAm || categoryEn || item.goodsCategoryId.slice(0, 8)
      : categoryEn || categoryAm || item.goodsCategoryId.slice(0, 8);
  const rateLabel = `${Math.round(item.rate * 1000) / 10}%`;
  const active = normalizeStatus(item.status) === "ACTIVE";

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/excise-tariffs"
        parentLabel={t(locale, "nav.exciseTariffs")}
        currentLabel={title}
        entityCode={item.goodsCategory?.code ?? tariffId.slice(0, 8)}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="record"
        ariaLabel={t(locale, "common.entitySummary")}
        title={
          categoryEn || categoryAm ? (
            <BilingualName en={categoryEn} am={categoryAm} locale={locale} />
          ) : (
            title
          )
        }
        subtitle={t(locale, "nav.categories")}
        verified={active}
        verifiedLabel={t(locale, "common.verified")}
        status={item.status}
        meta={[
          {
            id: "rate",
            label: t(locale, "catalog.exciseRate"),
            value: rateLabel,
            icon: "record",
          },
          {
            id: "effective-from",
            label: t(locale, "reference.effectiveFrom"),
            value: formatDate(item.effectiveFrom, locale),
            icon: "calendar",
          },
          {
            id: "effective-to",
            label: t(locale, "reference.effectiveTo"),
            value: formatDate(item.effectiveTo, locale),
            icon: "calendar",
          },
          {
            id: "category",
            label: t(locale, "catalog.goodsCategory"),
            value: categoryEn || categoryAm,
            icon: "uid",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "rate",
            label: t(locale, "catalog.exciseRate"),
            value: rateLabel,
            tone: "primary",
            icon: "record",
            tabId: "excise-overview",
          },
          {
            id: "effective-from",
            label: t(locale, "reference.effectiveFrom"),
            value: formatDate(item.effectiveFrom, locale) ?? "—",
            tone: "blue",
            icon: "calendar",
            tabId: "excise-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="excise-overview"
              title={t(locale, "detail.overview")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewCard
                title={t(locale, "nav.exciseTariffs")}
                description={t(locale, "catalog.overviewHint")}
                icon="record"
              >
                <DetailFieldGrid>
                  <DetailField
                    icon="uid"
                    label={t(locale, "catalog.goodsCategory")}
                    value={
                      categoryEn || categoryAm ? (
                        <BilingualName en={categoryEn} am={categoryAm} locale={locale} />
                      ) : undefined
                    }
                  />
                  <DetailField
                    icon="record"
                    label={t(locale, "catalog.exciseRate")}
                    value={rateLabel}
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
                    icon="overview"
                    label={t(locale, "common.status")}
                    value={item.status}
                  />
                </DetailFieldGrid>
              </DetailOverviewCard>
            </DetailPanel>

            <DetailPanel
              id="excise-edit"
              title={t(locale, "common.update")}
              tabLabel={t(locale, "grid.edit")}
              tabIcon="edit"
            >
              <EditExciseTariffForm locale={locale} tariff={item} />
            </DetailPanel>
          </>
        }
      />
    </>
  );
}