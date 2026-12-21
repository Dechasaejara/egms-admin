import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listAdminReference } from "@/lib/api/admin";
import { listExciseTariffs } from "@/lib/api/excise-tariffs";
import {
  CreateExciseTariffForm,
  EditExciseTariffForm,
} from "@/components/forms/ExciseTariffForms";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ExciseTariffsPage() {
  const { locale } = await loadPageBootstrap();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const [tariffs, categories] = await Promise.all([
    query((token) => listExciseTariffs(token, { includeInactive: true })),
    query((token) => listAdminReference(token, "goods-categories")),
  ]);

  if (!tariffs.ok) {
    return <PageFailure locale={locale} error={tariffs.error} />;
  }
  if (!categories.ok) {
    return <PageFailure locale={locale} error={categories.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.exciseTariffsTitle")}
        description={t(locale, "admin.exciseTariffsBody")}
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          exportFilename="egms-excise-tariffs"
          viewHref="/excise-tariffs/{id}"
          create={{
            label: t(locale, "common.add"),
            title: t(locale, "admin.exciseTariffsTitle"),
            description: t(locale, "admin.exciseTariffsBody"),
            form: (
              <CreateExciseTariffForm locale={locale} categories={categories.data} modal />
            ),
          }}
          edit={{
            title: t(locale, "common.update"),
            description: t(locale, "admin.exciseTariffsBody"),
            forms: Object.fromEntries(
              tariffs.data.map((tariff) => [
                tariff.id,
                <EditExciseTariffForm key={tariff.id} locale={locale} tariff={tariff} modal />,
              ]),
            ),
          }}
          rowIds={tariffs.data.map((tariff) => tariff.id)}
          columns={[
            t(locale, "nav.categories"),
            t(locale, "catalog.exciseRate"),
            t(locale, "reference.effectiveFrom"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "admin.emptyExciseTariffs")}
          rows={tariffs.data.map((tariff) => {
            const category = tariff.goodsCategory;
            const categoryEn = category?.nameEn ?? category?.code;
            const categoryAm = category?.nameAm;
            return [
              categoryEn || categoryAm ? (
                <BilingualName
                  key={`${tariff.id}-c`}
                  en={categoryEn}
                  am={categoryAm}
                  locale={locale}
                />
              ) : (
                tariff.goodsCategoryId.slice(0, 8)
              ),
              `${Math.round(tariff.rate * 1000) / 10}%`,
              formatDate(tariff.effectiveFrom, locale),
              <StatusBadge key={`${tariff.id}-s`} status={tariff.status} locale={locale} />,
            ];
          })}
          searchValues={tariffs.data.map((tariff) =>
            [
              tariff.goodsCategory?.code,
              tariff.goodsCategory?.nameEn,
              tariff.goodsCategory?.nameAm,
              tariff.rate,
              tariff.status,
            ]
              .filter(Boolean)
              .join(" "),
          )}
        />
      </PageListShell>
    </>
  );
}
