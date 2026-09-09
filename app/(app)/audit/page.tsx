import { listAuditEventsPage } from "@/lib/api/audit";
import { listOrganizations } from "@/lib/api/organizations";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import { query } from "@/lib/query";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{
    organizationId?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const locale = await getLocale();
  const params = await searchParams;
  const { organizationId } = params;
  const pagination = parseListPagination(params);

  const [organizations, events] = await Promise.all([
    query((token) => listOrganizations(token)),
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
            <span className="text-sm text-ink-soft">
              {t(locale, "grid.recordCount", { count: serverPagination.totalItems })}
            </span>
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
      <div className="detail-list-shell">
        {organizationId && serverPagination ? (
          <DataGrid
            locale={locale}
            features={{ filters: true, edit: false }}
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
          <p className="card card-ledger px-4 py-8 text-center text-sm text-ink-soft">
            {t(locale, "audit.filtersRequired")}
          </p>
        )}
      </div>
    </>
  );
}
