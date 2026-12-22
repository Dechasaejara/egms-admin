import "server-only";

import type { AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import { listCategoriesForFeature } from "@/features/reference/api";
import { listExciseTariffsForFeature } from "@/features/excise-tariffs/api";
import {
  EXCISE_TARIFF_ACTIVE_ONLY_VALUE,
  exciseTariffActiveFacetOptions,
  parseExciseTariffsListUrlQuery,
} from "@/features/excise-tariffs/schemas";
import {
  CreateExciseTariffForm,
  EditExciseTariffForm,
} from "@/features/excise-tariffs/forms/ExciseTariffForms";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { query, type FeatureResult } from "@/lib/query";
import type { AdminReferenceRow, ExciseTariff } from "@/lib/api/types"; // pragma: allowlist secret

type ExciseTariffsListModel = {
  tariffs: ExciseTariff[];
  categories: AdminReferenceRow[]; // pragma: allowlist secret
  includeInactive: boolean;
};

async function loadExciseTariffsListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<ExciseTariffsListModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" }; // pragma: allowlist secret

  const { includeInactive } = parseExciseTariffsListUrlQuery(params);

  const [tariffs, categories] = await Promise.all([
    query((token) =>
      listExciseTariffsForFeature(token, { includeInactive }),
    ),
    query((token) => listCategoriesForFeature(token)),
  ]);

  if (!tariffs.ok) return { kind: "error", error: tariffs.error };
  if (!categories.ok) return { kind: "error", error: categories.error };

  return {
    kind: "ok",
    data: {
      tariffs: tariffs.data,
      categories: categories.data,
      includeInactive,
    },
  };
}

export async function ExciseTariffsListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadExciseTariffsListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { tariffs, categories, includeInactive } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.exciseTariffsTitle")} // pragma: allowlist secret
        description={t(locale, "admin.exciseTariffsBody")} // pragma: allowlist secret
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={SERVER_LIST_GRID_FEATURES}
          exportFilename="egms-excise-tariffs"
          toolbar={
            <ServerListToolbar
              locale={locale}
              facets={[
                {
                  param: "includeInactive",
                  value: includeInactive ? "" : EXCISE_TARIFF_ACTIVE_ONLY_VALUE,
                  options: exciseTariffActiveFacetOptions(locale),
                  placeholder: t(locale, "grid.allValues"),
                  ariaLabel: t(locale, "common.status"),
                },
              ]}
            />
          }
          viewHref="/excise-tariffs/{id}"
          create={{
            label: t(locale, "common.add"),
            title: t(locale, "admin.exciseTariffsTitle"), // pragma: allowlist secret
            description: t(locale, "admin.exciseTariffsBody"), // pragma: allowlist secret
            form: (
              <CreateExciseTariffForm locale={locale} categories={categories} modal />
            ),
          }}
          edit={{
            title: t(locale, "common.update"),
            description: t(locale, "admin.exciseTariffsBody"), // pragma: allowlist secret
            forms: Object.fromEntries(
              tariffs.map((tariff) => [
                tariff.id,
                <EditExciseTariffForm key={tariff.id} locale={locale} tariff={tariff} modal />,
              ]),
            ),
          }}
          rowIds={tariffs.map((tariff) => tariff.id)}
          columns={[
            t(locale, "nav.categories"),
            t(locale, "catalog.exciseRate"),
            t(locale, "reference.effectiveFrom"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "admin.emptyExciseTariffs")} // pragma: allowlist secret
          rows={tariffs.map((tariff) => {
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
        />
      </PageListShell>
    </>
  );
}
