import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import {
  createMaintenanceWindowAction,
  createCipWindowAction,
} from "@/lib/actions/platform";
import { listFacilities } from "@/lib/api/facilities";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listMaintenanceWindows, listCipWindows } from "@/lib/api/platform";
import type { ScheduleWindow } from "@/lib/api/types";
import { ScheduleWindowForm } from "@/components/platform/ScheduleWindowForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { ButtonLink } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import type { DataGridCreate } from "@/components/ui/data-grid/types";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListSection, PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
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
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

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
    return <BilingualName en={row.facility.nameEn} am={row.facility.nameAm} locale={locale} />;
  }
  if (row.organization?.legalNameEn) {
    return (
      <BilingualName en={row.organization.legalNameEn} am={row.organization.legalNameAm} locale={locale} />
    );
  }
  return row.organizationId?.slice(0, 8) ?? "—";
}

function WindowTable({
  locale,
  rows,
  create,
  viewHref,
}: {
  locale: Locale;
  rows: ScheduleWindow[];
  create?: DataGridCreate;
  viewHref: string;
}) {
  return (
    <DataGrid
      locale={locale}
      features={LIST_GRID_FEATURES}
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

export default async function SchedulesPage({
  searchParams,
}: {
  searchParams: Promise<{
    organizationId?: string;
    facilityId?: string;
    productionLineId?: string;
    status?: string;
  }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadSchedules(user)) return <ForbiddenState locale={locale} />;

    const organizationId = await resolveOrganizationScope(params.organizationId);
  const { status } = params;
  const upcoming = status !== "CANCELLED";
  const filters = { organizationId, upcoming, status: upcoming ? undefined : "CANCELLED" };
  const readCip = canReadCipWindows(user);
  const readMaintenance = canReadMaintenanceWindows(user);
  const [organizations, cip, maintenance, facilities] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    readCip
      ? query((token) => listCipWindows(token, filters))
      : Promise.resolve({ ok: true as const, data: [] as ScheduleWindow[] }),
    readMaintenance
      ? query((token) => listMaintenanceWindows(token, filters))
      : Promise.resolve({ ok: true as const, data: [] as ScheduleWindow[] }),
    organizationId ? query((token) => listFacilities(token, organizationId)) : Promise.resolve(null),
  ]);
  if (readCip && !cip.ok) return <PageFailure locale={locale} error={cip.error} />;
  if (readMaintenance && !maintenance.ok) return <PageFailure locale={locale} error={maintenance.error} />;

  const cipRows = cip.ok ? cip.data : [];
  const maintenanceRows = maintenance.ok ? maintenance.data : [];

  const selected = organizations.ok
    ? organizations.data.find((org) => org.id === organizationId)
    : undefined;
  const canFileCip =
    canSubmitCipWindows(user) &&
    Boolean(organizationId) &&
    (!selected?.status || selected.status === "ACTIVE");
  const canFileMaintenance =
    canSubmitMaintenanceWindows(user) &&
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
            <ButtonLink
              href={upcoming ? "/schedules?status=CANCELLED" : "/schedules"}
              variant="secondary"
              size="sm"
            >
              {upcoming ? t(locale, "platform.showCancelled") : t(locale, "platform.showUpcoming")}
            </ButtonLink>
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
