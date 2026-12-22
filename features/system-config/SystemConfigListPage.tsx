import "server-only";

import type { AuthUser, SystemConfig } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import { listSystemConfigForFeature } from "@/features/system-config/api";
import { CreateSystemConfigForm } from "@/features/system-config/forms/CreateSystemConfigForm";
import { EditSystemConfigForm } from "@/features/system-config/forms/EditSystemConfigForm";
import { parseSystemConfigListUrlQuery } from "@/features/system-config/schemas";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";
import { formatConfigValue } from "@/features/system-config/system-config";

type SystemConfigListModel = {
  rows: SystemConfig[];
  serverPagination: ReturnType<typeof toServerPagination>;
};

async function loadSystemConfigListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<SystemConfigListModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" }; // pragma: allowlist secret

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
        title={t(locale, "admin.configTitle")} // pragma: allowlist secret
        description={t(locale, "admin.configBody")} // pragma: allowlist secret
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: serverPagination.totalItems })}
          </span>
        }
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={SERVER_LIST_GRID_FEATURES}
          serverPagination={serverPagination}
          create={{
            label: t(locale, "admin.newConfig"), // pragma: allowlist secret
            title: t(locale, "admin.newConfig"), // pragma: allowlist secret
            description: t(locale, "admin.configBody"), // pragma: allowlist secret
            form: <CreateSystemConfigForm locale={locale} />,
          }}
          edit={{
            title: t(locale, "admin.editConfigTitle"), // pragma: allowlist secret
            description: t(locale, "admin.editConfigBody"), // pragma: allowlist secret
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
          columns={[
            t(locale, "admin.configKey"), // pragma: allowlist secret
            t(locale, "admin.configValue"), // pragma: allowlist secret
            t(locale, "admin.environment"), // pragma: allowlist secret
            t(locale, "admin.sensitive"), // pragma: allowlist secret
          ]}
          empty={t(locale, "admin.emptyConfig")} // pragma: allowlist secret
          rows={rows.map((item) => [
            <span key={`${item.key}-k`} className="font-mono font-medium">
              {item.key}
            </span>,
            <span key={`${item.key}-v`} className="text-sm">
              {formatConfigValue(item, locale)}
            </span>,
            item.environment ?? "default",
            item.isSensitive ? t(locale, "admin.sensitive") : "—", // pragma: allowlist secret
          ])}
        />
      </PageListShell>
    </>
  );
}
