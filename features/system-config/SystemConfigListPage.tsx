import "server-only";

import type { AuthUser, SystemConfig } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { listSystemConfigForFeature } from "@/features/system-config/api";
import { CreateSystemConfigForm } from "@/features/system-config/forms/CreateSystemConfigForm";
import { EditSystemConfigForm } from "@/features/system-config/forms/EditSystemConfigForm";
import { parseSystemConfigListUrlQuery } from "@/features/system-config/list-query";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";
import { formatConfigValue } from "@/lib/system-config";

type SystemConfigListModel = {
  rows: SystemConfig[];
  serverPagination: ReturnType<typeof toServerPagination>;
};

async function loadSystemConfigListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<SystemConfigListModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const urlQuery = parseSystemConfigListUrlQuery(params);
  const configs = await query((token) =>
    listSystemConfigForFeature(token, {
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
    }),
  );
  if (!configs.ok) return { kind: "error", error: configs.error };

  return {
    kind: "ok",
    data: {
      rows: configs.data.data,
      serverPagination: toServerPagination(
        configs.data.pageInfo,
        urlQuery.pageSize,
        urlQuery.page,
      ),
    },
  };
}

export async function SystemConfigListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadSystemConfigListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { rows, serverPagination } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.configTitle")}
        description={t(locale, "admin.configBody")}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: serverPagination.totalItems })}
          </span>
        }
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          serverPagination={serverPagination}
          create={{
            label: t(locale, "admin.newConfig"),
            title: t(locale, "admin.newConfig"),
            description: t(locale, "admin.configBody"),
            form: <CreateSystemConfigForm locale={locale} />,
          }}
          edit={{
            title: t(locale, "admin.editConfigTitle"),
            description: t(locale, "admin.editConfigBody"),
            forms: Object.fromEntries(
              rows.map((config) => [
                config.key,
                <EditSystemConfigForm
                  key={config.key}
                  locale={locale}
                  config={config}
                  modal
                />,
              ]),
            ),
          }}
          rowIds={rows.map((item) => item.key)}
          viewHref="/system-config/{id}"
          searchValues={rows.map((item) =>
            [
              item.key,
              item.environment,
              item.description,
              formatConfigValue(item, locale),
            ]
              .filter(Boolean)
              .join(" "),
          )}
          columns={[
            t(locale, "admin.configKey"),
            t(locale, "admin.configValue"),
            t(locale, "admin.environment"),
            t(locale, "admin.sensitive"),
          ]}
          empty={t(locale, "admin.emptyConfig")}
          rows={rows.map((item) => [
            <span key={`${item.key}-k`} className="font-mono font-medium">
              {item.key}
            </span>,
            <span key={`${item.key}-v`} className="text-sm">
              {formatConfigValue(item, locale)}
            </span>,
            item.environment ?? "default",
            item.isSensitive ? t(locale, "admin.sensitive") : "—",
          ])}
        />
      </PageListShell>
    </>
  );
}
