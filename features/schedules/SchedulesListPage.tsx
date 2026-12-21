import "server-only";

import type { AuthUser, ScheduleWindow } from "@/lib/api/types";
import {
  createCipWindowAction,
  createMaintenanceWindowAction,
} from "@/lib/actions/platform";
import {
  listCipWindowsForFeature,
  listMaintenanceWindowsForFeature,
  listOrganizationsForScopePicker,
  listScheduleFacilitiesForFeature,
} from "@/features/schedules/api";
import {
  parseListSchedulesQuery,
  safeParseListSchedulesQuery,
} from "@/features/schedules/schemas";
import { scheduleStatusFacetOptions } from "@/features/schedules/list-query";
import { ScheduleWindowForm } from "@/features/schedules/forms/ScheduleWindowForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import type { DataGridCreate } from "@/components/ui/data-grid/types";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListSection, PageListShell } from "@/components/ui/PageListShell";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  canReadCipWindows,
  canReadMaintenanceWindows,
  canReadSchedules,
  canSubmitCipWindows,
  canSubmitMaintenanceWindows,
} from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function placeName(row: ScheduleWindow, locale: Locale) {
  if (row.productionLine?.nameEn || row.productionLine?.name) {
    return (
      <BilingualName
        en={row.productionLine.nameEn || row.productionLine.name}
        am={row.productionLine.nameAm}
        locale={locale}
      />
    );
  }
  if (row.facility?.nameEn) {
    return (
      <BilingualName en={row.facility.nameEn} am={row.facility.nameAm} locale={locale} />
    );
  }
  if (row.organization?.legalNameEn) {
    return (
      <BilingualName
        en={row.organization.legalNameEn}
        am={row.organization.legalNameAm}
        locale={locale}
      />
    );
  }
  return row.organizationId?.slice(0, 8) ?? "—";
}

function WindowTable({
  locale,
  rows,
  create,
  viewHref,
  status,
}: {
  locale: Locale;
  rows: ScheduleWindow[];
  create?: DataGridCreate;
  viewHref: string;
  status?: string;
}) {
  return (
    <DataGrid
      locale={locale}
      features={SERVER_LIST_GRID_FEATURES}
      toolbar={
        <ServerListToolbar
          locale={locale}
          facets={[
            {
              value: status ?? "",
              options: scheduleStatusFacetOptions(locale),
              placeholder: t(locale, "platform.showUpcoming"),
              ariaLabel: t(locale, "common.status"),
            },
          ]}
        />
      }
      viewHref={viewHref}
      create={create}
      rowIds={rows.map((row) => row.id)}
      columns={[
        t(locale, "common.organization"),
        t(locale, "platform.startsAt"),
        t(locale, "platform.endsAtLabel"),
        t(locale, "platform.durationMinutes"),
        t(locale, "common.status"),
      ]}
      empty={t(locale, "platform.emptyWindows")}
      rows={rows.map((row) => [
        placeName(row, locale),
        formatDateTime(row.startsAt, locale),
        formatDateTime(row.endsAt, locale),
        String(row.durationMinutes ?? "—"),
        <StatusBadge key={`${row.id}-s`} status={row.status} locale={locale} />,
      ])}
    />
  );
}

export async function SchedulesListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  if (!canReadSchedules(actor)) return <ForbiddenState locale={locale} />;

  const parsedQuery = safeParseListSchedulesQuery({
    organizationId: one(params.organizationId),
    facilityId: one(params.facilityId),
    productionLineId: one(params.productionLineId),
    status: one(params.status),
    page: one(params.page),
    pageSize: one(params.pageSize),
    limit: one(params.limit),
  });
  const urlQuery = parsedQuery.success
    ? parsedQuery.data
    : parseListSchedulesQuery({});
  const organizationId = await resolveOrganizationScope(urlQuery.organizationId);
  const filters = { ...urlQuery, organizationId };
  const readCip = canReadCipWindows(actor);
  const readMaintenance = canReadMaintenanceWindows(actor);
  const [organizations, cip, maintenance, facilities] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    readCip
      ? query((token) => listCipWindowsForFeature(token, filters))
      : Promise.resolve({ ok: true as const, data: [] as ScheduleWindow[] }),
    readMaintenance
      ? query((token) => listMaintenanceWindowsForFeature(token, filters))
      : Promise.resolve({ ok: true as const, data: [] as ScheduleWindow[] }),
    organizationId
      ? query((token) => listScheduleFacilitiesForFeature(token, organizationId))
      : Promise.resolve(null),
  ]);
  if (readCip && !cip.ok) return <PageFailure locale={locale} error={cip.error} />;
  if (readMaintenance && !maintenance.ok) {
    return <PageFailure locale={locale} error={maintenance.error} />;
  }

  const cipRows = cip.ok ? cip.data : [];
  const maintenanceRows = maintenance.ok ? maintenance.data : [];
  const selected = organizations.ok
    ? organizations.data.find((org) => org.id === organizationId)
    : undefined;
  const canFileCip =
    canSubmitCipWindows(actor) &&
    Boolean(organizationId) &&
    (!selected?.status || selected.status === "ACTIVE");
  const canFileMaintenance =
    canSubmitMaintenanceWindows(actor) &&
    Boolean(organizationId) &&
    (!selected?.status || selected.status === "ACTIVE");

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "platform.schedulesTitle")}
        description={t(locale, "platform.schedulesBody")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {organizations.ok ? (
              <OrganizationScopeFilter
                locale={locale}
                organizations={organizations.data}
                value={organizationId}
                alsoClear={["facilityId", "productionLineId"]}
              />
            ) : (
              <SectionFailure locale={locale} error={organizations.error} />
            )}
          </div>
        }
      />
      <PageListShell>
        {!canFileCip && !canFileMaintenance ? (
          <p className="ui-section-desc">{t(locale, "platform.fileHint")}</p>
        ) : null}
        {readCip ? (
          <ListSection title={t(locale, "platform.cip")}>
            <WindowTable
              locale={locale}
              rows={cipRows}
              status={urlQuery.status}
              viewHref="/schedules/cip/{id}"
              create={
                canFileCip && organizationId
                  ? {
                      label: t(locale, "platform.fileCip"),
                      title: t(locale, "platform.fileCip"),
                      description: t(locale, "platform.schedulesBody"),
                      form: (
                        <ScheduleWindowForm
                          locale={locale}
                          organizationId={organizationId}
                          facilities={facilities?.ok ? facilities.data : []}
                          action={createCipWindowAction}
                          submitLabel={t(locale, "platform.fileWindow")}
                        />
                      ),
                    }
                  : undefined
              }
            />
          </ListSection>
        ) : null}
        {readMaintenance ? (
          <ListSection title={t(locale, "platform.maintenance")}>
            <WindowTable
              locale={locale}
              rows={maintenanceRows}
              status={urlQuery.status}
              viewHref="/schedules/maintenance/{id}"
              create={
                canFileMaintenance && organizationId
                  ? {
                      label: t(locale, "platform.fileMaintenance"),
                      title: t(locale, "platform.fileMaintenance"),
                      description: t(locale, "platform.schedulesBody"),
                      form: (
                        <ScheduleWindowForm
                          locale={locale}
                          organizationId={organizationId}
                          facilities={facilities?.ok ? facilities.data : []}
                          action={createMaintenanceWindowAction}
                          submitLabel={t(locale, "platform.fileWindow")}
                        />
                      ),
                    }
                  : undefined
              }
            />
          </ListSection>
        ) : null}
      </PageListShell>
    </>
  );
}
