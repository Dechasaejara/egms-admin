import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listAuditEventsPage } from "@/lib/api/audit";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { DataGrid } from "@/components/ui/DataGrid";
import { DateField } from "@/components/ui/DateField";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{
    organizationId?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const [params, { locale }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const organizationId = await resolveOrganizationScope(params.organizationId);
  const pagination = parseListPagination(params);

  const [organizations, events] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    organizationId
      ? query((token) =>
          listAuditEventsPage(token, {
            organizationId,
            page: pagination.page,
            pageSize: pagination.pageSize,
          }),
        )
      : Promise.resolve(null),
  ]);

  if (events && !events.ok) {
    return <PageFailure locale={locale} error={events.error} />;
  }

  const rows = events?.ok ? events.data.data : [];
  const serverPagination =
    events?.ok && organizationId
      ? toServerPagination(events.data.pageInfo, pagination.pageSize)
      : null;

  return (
    <>
      <PageHeader
        title={t(locale, "audit.title")}
        description={t(locale, "audit.description")}
        locale={locale}
        meta={
          serverPagination ? (
            <span>{t(locale, "grid.recordCount", { count: serverPagination.totalItems })}</span>
          ) : null
        }
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationId}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        <form action="/api/audit-export" className="mb-4 flex flex-wrap items-end gap-3">
          {organizationId ? (
            <input type="hidden" name="organizationId" value={organizationId} />
          ) : null}
          <label className="grid gap-1 text-sm">
            <span>{t(locale, "ops.auditFrom")}</span>
            <DateField locale={locale} name="from" required />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t(locale, "ops.auditTo")}</span>
            <DateField locale={locale} name="to" required />
          </label>
          <button className="btn btn-ghost" type="submit">
            {t(locale, "ops.auditExport")}
          </button>
        </form>
        <p className="ui-section-desc">{t(locale, "ops.auditExportHint")}</p>
        {organizationId && serverPagination ? (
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
              ]
                .filter(Boolean)
                .join(" "),
            )}
            columns={[
              t(locale, "common.when"),
              t(locale, "common.resourceType"),
              t(locale, "common.action"),
              t(locale, "common.actor"),
              t(locale, "audit.outcome"),
            ]}
            empty={t(locale, "audit.empty")}
            rows={rows.map((event) => [
              formatDate(event.createdAt ?? event.timestamp, locale),
              event.resourceType ?? "—",
              event.action ?? "—",
              <span key={`${event.id}-a`} className="font-mono">
                {event.actorUserId ?? event.actorType ?? "—"}
              </span>,
              <StatusBadge key={event.id} status={event.outcome} locale={locale} />,
            ])}
          />
        ) : (
          <PageEmptyState>{t(locale, "audit.filtersRequired")}</PageEmptyState>
        )}
      </PageListShell>
    </>
  );
}
