import { listAuditEvents } from "@/lib/api/audit";
import { listOrganizations } from "@/lib/api/organizations";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const { organizationId } = await searchParams;

  const [organizations, events] = await Promise.all([
    query((token) => listOrganizations(token)),
    organizationId
      ? query((token) => listAuditEvents(token, { organizationId }))
      : Promise.resolve({ ok: true as const, data: [] }),
  ]);

  if (events.ok === false) {
    return <PageFailure locale={locale} error={events.error} />;
  }

  return (
    <>
      <PageHeader
        title={t(locale, "audit.title")}
        description={t(locale, "audit.description")}
        locale={locale}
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
        <DataGrid
          locale={locale}
          features={{ filters: true, edit: false }}
          exportFilename="egms-audit-events"
          rowIds={events.data.map((event) => event.id)}
          searchValues={events.data.map((event) =>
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
          empty={
            organizationId ? t(locale, "audit.empty") : t(locale, "audit.filtersRequired")
          }
          rows={events.data.map((event) => [
            formatDate(event.createdAt ?? event.timestamp, locale),
            event.resourceType ?? "—",
            event.action ?? "—",
            <span key={`${event.id}-a`} className="font-mono">
              {event.actorUserId ?? event.actorType ?? "—"}
            </span>,
            <StatusBadge key={event.id} status={event.outcome} locale={locale} />,
          ])}
        />
      </div>
    </>
  );
}
