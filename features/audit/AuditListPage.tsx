import "server-only";

import type { AuthUser } from "@/lib/api/types";
import { canReadAdminAudit } from "@/lib/auth/permissions"; // pragma: allowlist secret
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listAuditEventsForFeature } from "@/features/audit/api";
import { AuditRangeToolbar } from "@/features/audit/components/AuditRangeToolbar";
import { AuditExportForm } from "@/features/audit/components/AuditExportForm";
import { parseAuditListUrlQuery } from "@/features/audit/schemas";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  isAuditDateRangeValid,
  isAuditListOffsetAllowed,
} from "@/features/audit/audit-query";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { toServerPagination } from "@/lib/list-pagination";
import {
  organizationScopeParam,
  resolveOrganizationScope,
} from "@/lib/organization-scope.server";
import { query, type FeatureResult } from "@/lib/query";
import type { AuditEvent } from "@/lib/api/types";
import type { QueryFailure } from "@/lib/query";

type AuditListModel = {
  rows: AuditEvent[];
  queryWindow: { from: string; to: string };
  range: { from: string; to: string };
  rangeValid: boolean;
  offsetAllowed: boolean;
  organizationId?: string;
  organizationParam?: string;
  resourceType?: string;
  action?: string;
  actorUserId?: string;
  organizations:
    | { ok: true; data: Awaited<ReturnType<typeof listOrganizationsForScopePicker>> }
    | { ok: false; error: QueryFailure };
  serverPagination: ReturnType<typeof toServerPagination> | null;
};

async function loadAuditListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<AuditListModel>> {
  if (!canReadAdminAudit(actor)) return { kind: "forbidden" }; // pragma: allowlist secret

  const urlQuery = parseAuditListUrlQuery(params);
  const organizationId = await resolveOrganizationScope(urlQuery.organizationId);
  const organizationParam = await organizationScopeParam(urlQuery.organizationId);
  const rangeValid = isAuditDateRangeValid(urlQuery.from, urlQuery.to);
  const offsetAllowed = isAuditListOffsetAllowed(urlQuery.page, urlQuery.pageSize);

  const [organizations, events] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    rangeValid && offsetAllowed
      ? query((token) =>
          listAuditEventsForFeature(token, {
            organizationId,
            from: urlQuery.from,
            to: urlQuery.to,
            resourceType: urlQuery.resourceType,
            action: urlQuery.action,
            actorUserId: urlQuery.actorUserId,
            page: urlQuery.page,
            pageSize: urlQuery.pageSize,
          }),
        )
      : Promise.resolve(null),
  ]);

  if (events && !events.ok) return { kind: "error", error: events.error };

  const page = events?.ok ? events.data : null;
  const rows = page?.data ?? [];
  const queryWindow = page?.queryWindow ?? { from: urlQuery.from, to: urlQuery.to };
  const serverPagination = page
    ? toServerPagination(page.pageInfo, urlQuery.pageSize, urlQuery.page)
    : null;

  return {
    kind: "ok",
    data: {
      rows,
      queryWindow,
      range: { from: urlQuery.from, to: urlQuery.to },
      rangeValid,
      offsetAllowed,
      organizationId,
      organizationParam,
      resourceType: urlQuery.resourceType,
      action: urlQuery.action,
      actorUserId: urlQuery.actorUserId,
      organizations,
      serverPagination,
    },
  };
}

export async function AuditListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadAuditListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const {
    rows,
    queryWindow,
    range,
    rangeValid,
    offsetAllowed,
    organizationId,
    organizationParam,
    resourceType,
    action,
    actorUserId,
    organizations,
    serverPagination,
  } = model.data;

  return (
    <>
      <PageHeader
        title={t(locale, "audit.title")}
        description={t(locale, "audit.description")}
        locale={locale}
        meta={
          <span className="flex flex-col gap-0.5 text-sm text-muted sm:flex-row sm:items-center sm:gap-3">
            <span>
              {t(locale, "audit.queryWindow", {
                from: queryWindow.from,
                to: queryWindow.to,
              })}
            </span>
            {serverPagination ? (
              <span>
                {t(locale, "grid.recordCount", {
                  count: serverPagination.totalItems,
                })}
              </span>
            ) : null}
          </span>
        }
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationParam}
              includeAll
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        {!organizations.ok ? (
          <SectionFailure locale={locale} error={organizations.error} />
        ) : null}
        <AuditRangeToolbar
          locale={locale}
          range={range}
          organizationScopeParam={organizationParam}
          resourceType={resourceType}
          action={action}
          actorUserId={actorUserId}
        />
        <AuditExportForm
          locale={locale}
          range={range}
          organizationId={organizationId}
        />
        <p className="ui-section-desc mb-4">{t(locale, "ops.auditExportHint")}</p>
        {!rangeValid ? (
          <PageEmptyState>{t(locale, "audit.rangeInvalid")}</PageEmptyState>
        ) : !offsetAllowed ? (
          <PageEmptyState>{t(locale, "audit.pageOffsetLimit")}</PageEmptyState>
        ) : serverPagination ? (
          <DataGrid
            locale={locale}
            features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
            exportFilename="egms-audit-events"
            serverPagination={serverPagination}
            rowIds={rows.map((event) => event.id)}
            mobilePrimaryColumnId="column-3"
            columns={[
              t(locale, "common.when"),
              t(locale, "common.resourceType"),
              t(locale, "common.action"),
              t(locale, "common.actor"),
              t(locale, "audit.outcome"),
              t(locale, "common.address"),
              t(locale, "audit.userAgent"),
              t(locale, "audit.correlationId"),
            ]}
            empty={t(locale, "audit.empty")}
            rows={rows.map((event) => [
              formatDate(event.createdAt ?? event.timestamp, locale),
              event.resourceType ?? "—",
              event.action ?? "—",
              <span key={`${event.id}-a`} className="font-mono text-xs">
                {event.actorUserId ?? event.actorType ?? "—"}
              </span>,
              <StatusBadge
                key={`${event.id}-o`}
                status={event.outcome}
                locale={locale}
              />,
              event.ipAddress ?? "—",
              <span
                key={`${event.id}-ua`}
                className="line-clamp-2 max-w-xs text-xs"
                title={event.userAgent}
              >
                {event.userAgent ?? "—"}
              </span>,
              <span key={`${event.id}-c`} className="font-mono text-xs">
                {event.correlationId ?? "—"}
              </span>,
            ])}
          />
        ) : (
          <PageEmptyState>{t(locale, "audit.empty")}</PageEmptyState>
        )}
      </PageListShell>
    </>
  );
}
