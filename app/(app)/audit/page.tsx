import { listAuditEvents } from "@/lib/api/audit";
import { DataGrid } from "@/components/ui/DataGrid";
import { Field } from "@/components/ui/Bilingual";
import { FilterForm } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SelectWorkingOrg } from "@/components/ui/SelectWorkingOrg";
import { requireOrganizationPage } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ resourceType?: string; action?: string }>;
}) {
  const locale = await getLocale();
  const { resourceType, action } = await searchParams;
  const scoped = await requireOrganizationPage();
  if (!scoped.ok) return <SelectWorkingOrg locale={locale} />;
  const { organization } = scoped;
  const ready = Boolean(resourceType && action);
  const events = resourceType && action
    ? await query((token) =>
        listAuditEvents(token, {
          organizationId: organization.id,
          resourceType,
          action,
        }),
      )
    : { ok: true as const, data: [] };
  if (!events.ok) {
    return <PageFailure locale={locale} error={events.error} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(locale, "audit.title")}
        description={t(locale, "audit.description")}
      />
      <FilterForm
        locale={locale}
        className="flex flex-col gap-2 sm:flex-row sm:flex-wrap"
        submitLabel={t(locale, "common.filter")}
      >
        <Field label={t(locale, "common.resourceType")}>
          <input
            className="field max-w-xs"
            name="resourceType"
            defaultValue={resourceType}
            required
          />
        </Field>
        <Field label={t(locale, "common.action")}>
          <input
            className="field max-w-xs"
            name="action"
            defaultValue={action}
            required
          />
        </Field>
      </FilterForm>
      {ready ? (
        <DataGrid
          locale={locale}
          features={{ filters: true }}
          rowIds={events.data.map((event) => event.id)}
          columns={[
            t(locale, "common.when"),
            t(locale, "common.action"),
            t(locale, "common.actor"),
            t(locale, "common.outcome"),
          ]}
          empty={t(locale, "audit.empty")}
          rows={events.data.map((event) => [
            formatDate(event.createdAt ?? event.timestamp, locale),
            event.action ?? event.resourceType ?? "—",
            <span key={`${event.id}-a`} className="font-mono">{event.actorUserId ?? event.actorType ?? "—"}</span>,
            <StatusBadge key={event.id} status={event.outcome} />,
          ])}
        />
      ) : (
        <p className="card card-ledger px-4 py-10 text-center text-sm text-ink-soft">
          {t(locale, "audit.filtersRequired")}
        </p>
      )}
    </div>
  );
}
