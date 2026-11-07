import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import Link from "next/link";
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
import { DataGrid } from "@/components/ui/DataGrid";
import type { DataGridCreate } from "@/components/ui/data-grid/types";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListSection, PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canReadSchedules, canSubmitSchedules } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatDateTime } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";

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
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canReadSchedules(user)) return <ForbiddenState locale={locale} />;

  const params = await searchParams;
  const organizationId = await resolveOrganizationScope(params.organizationId);
  const { status } = params;
  const upcoming = status !== "CANCELLED";
  const filters = { organizationId, upcoming, status: upcoming ? undefined : "CANCELLED" };
  const [organizations, cip, maintenance, facilities] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    query((token) => listCipWindows(token, filters)),
    query((token) => listMaintenanceWindows(token, filters)),
    organizationId ? query((token) => listFacilities(token, organizationId)) : Promise.resolve(null),
  ]);
  if (!cip.ok) return <PageFailure locale={locale} error={cip.error} />;
  if (!maintenance.ok) return <PageFailure locale={locale} error={maintenance.error} />;

  const selected = organizations.ok
    ? organizations.data.find((org) => org.id === organizationId)
    : undefined;
  const canFile =
    canSubmitSchedules(user) &&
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
            <Link className="btn btn-secondary btn-sm" href={upcoming ? "/schedules?status=CANCELLED" : "/schedules"}>
              {upcoming ? t(locale, "platform.showCancelled") : t(locale, "platform.showUpcoming")}
            </Link>
          </div>
        }
      />
      <PageListShell>
        {!canFile ? <p className="ui-section-desc">{t(locale, "platform.fileHint")}</p> : null}
        <ListSection title={t(locale, "platform.cip")}>
        <WindowTable
          locale={locale}
          rows={cip.data}
          viewHref="/schedules/cip/{id}"
          create={
            canFile && organizationId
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
        <ListSection title={t(locale, "platform.maintenance")}>
        <WindowTable
          locale={locale}
          rows={maintenance.data}
          viewHref="/schedules/maintenance/{id}"
          create={
            canFile && organizationId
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
      </PageListShell>
    </>
  );
}
