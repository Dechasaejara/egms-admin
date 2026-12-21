import "server-only";

import type { AuthUser, Broadcast, Organization } from "@/lib/api/types";
import { canManageBroadcasts } from "@/lib/auth/permissions";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { createBroadcastAction } from "@/lib/actions/platform";
import {
  getBroadcastOptionsForFeature,
  listBroadcastsForFeature,
} from "@/features/broadcasts/api";
import { BroadcastForm } from "@/features/broadcasts/forms/BroadcastForm";
import {
  broadcastStatusFacetOptions,
  parseBroadcastsListUrlQuery,
} from "@/features/broadcasts/list-query";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDateTime } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";
import type { BroadcastOptions } from "@/lib/api/types";

type BroadcastsListModel = {
  rows: Broadcast[];
  options: QueryResult<BroadcastOptions>;
  organizations: Organization[];
  serverPagination: ReturnType<typeof toServerPagination>;
  status?: string;
};

async function loadBroadcastsListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<BroadcastsListModel>> {
  if (!canManageBroadcasts(actor)) return { kind: "forbidden" };

  const urlQuery = parseBroadcastsListUrlQuery(params);
  const [rows, options, organizations] = await Promise.all([
    query((token) =>
      listBroadcastsForFeature(token, {
        status: urlQuery.status,
        page: urlQuery.page,
        pageSize: urlQuery.pageSize,
      }),
    ),
    query((token) => getBroadcastOptionsForFeature(token)),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
  if (!rows.ok) return { kind: "error", error: rows.error };

  return {
    kind: "ok",
    data: {
      rows: rows.data.data,
      options,
      organizations: organizations.ok ? organizations.data : [],
      status: urlQuery.status,
      serverPagination: toServerPagination(
        rows.data.pageInfo,
        urlQuery.pageSize,
        urlQuery.page,
      ),
    },
  };
}

export async function BroadcastsListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadBroadcastsListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { rows, options, organizations, serverPagination, status } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "platform.broadcastsTitle")}
        description={t(locale, "platform.broadcastsBody")}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: serverPagination.totalItems })}
          </span>
        }
      />
      <PageListShell>
        {!options.ok ? (
          <SectionFailure locale={locale} error={options.error} />
        ) : null}
        <DataGrid
          locale={locale}
          features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
          exportFilename="egms-broadcasts"
          viewHref="/broadcasts/{id}"
          serverPagination={serverPagination}
          toolbar={
            <ServerListToolbar
              locale={locale}
              facets={[
                {
                  value: status ?? "",
                  options: broadcastStatusFacetOptions(locale),
                  placeholder: t(locale, "grid.allValues"),
                  ariaLabel: t(locale, "common.status"),
                },
              ]}
            />
          }
          create={
            options.ok
              ? {
                  label: t(locale, "platform.saveBroadcast"),
                  title: t(locale, "platform.saveBroadcast"),
                  description: t(locale, "platform.broadcastsBody"),
                  form: (
                    <BroadcastForm
                      locale={locale}
                      options={options.data}
                      organizations={organizations}
                      action={createBroadcastAction}
                      submitLabel={t(locale, "platform.saveBroadcast")}
                      allowPublish
                    />
                  ),
                }
              : undefined
          }
          rowIds={rows.map((row) => row.id)}
          columns={[
            t(locale, "common.name"),
            t(locale, "platform.mode"),
            t(locale, "platform.audience"),
            t(locale, "platform.startsAt"),
            t(locale, "common.status"),
          ]}
          empty={
            status
              ? t(locale, "grid.noResults")
              : t(locale, "platform.emptyBroadcasts")
          }
          rows={rows.map((row) => [
            row.title,
            row.mode,
            row.audience,
            formatDateTime(row.startsAt, locale),
            <StatusBadge key={`${row.id}-s`} status={row.status} locale={locale} />,
          ])}
        />
      </PageListShell>
    </>
  );
}
