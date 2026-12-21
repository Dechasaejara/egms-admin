import "server-only";

import type { AuthUser, ExciseTariff } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { getExciseTariffForFeature } from "@/features/excise-tariffs/api";
import { EditExciseTariffForm } from "@/features/excise-tariffs/forms/ExciseTariffForms";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult } from "@/lib/query";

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

  return (
    <>
      <PageHeader
        locale={locale}
        title={categoryEn ?? categoryAm ?? item.goodsCategoryId.slice(0, 8)}
        status={item.status}
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "nav.categories")}
                value={
                  categoryEn || categoryAm ? (
                    <BilingualName en={categoryEn} am={categoryAm} locale={locale} />
                  ) : undefined
                }
              />
              <DetailField
                label={t(locale, "catalog.exciseRate")}
                value={`${Math.round(item.rate * 1000) / 10}%`}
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
                label={t(locale, "common.status")}
                value={<StatusBadge status={item.status} locale={locale} />}
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <DetailPanel title={t(locale, "common.update")} tone="aside">
            <EditExciseTariffForm locale={locale} tariff={item} />
          </DetailPanel>
        }
      />
    </>
  );
}
