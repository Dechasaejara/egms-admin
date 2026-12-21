import { notFound } from "next/navigation";
import { getExciseTariff } from "@/lib/api/excise-tariffs";
import { EditExciseTariffForm } from "@/components/forms/ExciseTariffForms";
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
import { requireAdminPage } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ExciseTariffDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
    const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

    const tariff = await queryRecord((token) => getExciseTariff(token, id));
  if (!tariff.ok) {
    if (tariff.error.status === 404) notFound();
    return <PageFailure locale={locale} error={tariff.error} />;
  }

  const item = tariff.data;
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
