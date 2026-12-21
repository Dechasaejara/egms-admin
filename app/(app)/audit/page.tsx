import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listAuditEventsPage } from "@/lib/api/audit";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { AuditExportForm, AuditRangeToolbar } from "@/components/audit/AuditRangeToolbar";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  isAuditDateRangeValid,
  isAuditListOffsetAllowed,
  parseAuditDateRange,
} from "@/lib/audit-query";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import {
  organizationScopeParam,
  resolveOrganizationScope,
} from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import { canReadAdminAudit } from "@/lib/auth/permissions";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

function formatQueryWindow(
  locale: Parameters<typeof t>[0],
  from: string,
  to: string,
) {
  return t(locale, "audit.queryWindow", { from, to });
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{
    organizationId?: string;
    from?: string;
    to?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  if (!canReadAdminAudit(session.user)) {
    return <ForbiddenState locale={locale} />;
  }
  const organizationId = await resolveOrganizationScope(params.organizationId);
  const organizationParam = await organizationScopeParam(params.organizationId);
  const range = parseAuditDateRange(params);
  const pagination = parseListPagination(params);
  const rangeValid = isAuditDateRangeValid(range.from, range.to);
  const offsetAllowed = isAuditListOffsetAllowed(pagination.page, pagination.pageSize);

  const [organizations, events] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    rangeValid && offsetAllowed
      ? query((token) =>
          listAuditEventsPage(token, {
            organizationId,
            from: range.from,
            to: range.to,
            page: pagination.page,
            pageSize: pagination.pageSize,
          }),
        )
      : Promise.resolve(null),
  ]);

  if (events && !events.ok) {
    return <PageFailure locale={locale} error={events.error} />;
  }

  const page = events?.ok ? events.data : null;
  const rows = page?.data ?? [];
  const queryWindow = page?.queryWindow ?? range;
  const serverPagination = page
    ? toServerPagination(page.pageInfo, pagination.pageSize, pagination.page)
    : null;

  return (
    <>
      <PageHeader
        title={t(locale, "audit.title")}
        description={t(locale, "audit.description")}
        locale={locale}
        meta={
          <span className="flex flex-col gap-0.5 text-sm text-muted sm:flex-row sm:items-center sm:gap-3">
            <span>{formatQueryWindow(locale, queryWindow.from, queryWindow.to)}</span>
            {serverPagination ? (
              <span>{t(locale, "grid.recordCount", { count: serverPagination.totalItems })}</span>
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
        />
        <AuditExportForm locale={locale} range={range} organizationId={organizationId} />
        <p className="ui-section-desc mb-4">{t(locale, "ops.auditExportHint")}</p>
        {!rangeValid ? (
          <PageEmptyState>{t(locale, "audit.rangeInvalid")}</PageEmptyState>
        ) : !offsetAllowed ? (
          <PageEmptyState>{t(locale, "audit.pageOffsetLimit")}</PageEmptyState>
        ) : serverPagination ? (
          <DataGrid
            locale={locale}
            features={{ ...LIST_GRID_FEATURES, edit: false }}
            exportFilename="egms-audit-events"
            serverPagination={serverPagination}
            rowIds={rows.map((event) => event.id)}
            searchValues={rows.map((event) =>
              [
                event.action,
                event.resourceType,
                event.resourceId,
                event.actorUserId,
                event.actorType,
                event.outcome,
                event.message,
                event.ipAddress,
                event.userAgent,
                event.correlationId,
              ]
                .filter(Boolean)
                .join(" "),
            )}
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
              <StatusBadge key={`${event.id}-o`} status={event.outcome} locale={locale} />,
              event.ipAddress ?? "—",
              <span key={`${event.id}-ua`} className="line-clamp-2 max-w-xs text-xs" title={event.userAgent}>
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