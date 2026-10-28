import Link from "next/link";
import { Suspense } from "react";
import {
  cancelChangeoverWindowAction,
  cancelCipWindowAction,
  createChangeoverWindowAction,
  createCipWindowAction,
} from "@/lib/actions/platform";
import { listFacilities } from "@/lib/api/facilities";
import { listOrganizations } from "@/lib/api/organizations";
import { listChangeoverWindows, listCipWindows } from "@/lib/api/platform";
import { listProductionLines } from "@/lib/api/production-lines";
import type { ScheduleWindow } from "@/lib/api/types";
import { ScheduleScope } from "@/components/platform/ScheduleScope";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canReadSchedules, canSubmitSchedules } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatDateTime } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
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
  cancel,
}: {
  locale: Locale;
  rows: ScheduleWindow[];
  cancel: (id: string, prev: import("@/lib/actions/state").ActionState, formData: FormData) => Promise<import("@/lib/actions/state").ActionState>;
}) {
  return (
    <DataGrid
      locale={locale}
      features={{ filters: true, edit: false }}
      rowIds={rows.map((row) => row.id)}
      columns={[
        t(locale, "common.organization"),
        t(locale, "platform.startsAt"),
        t(locale, "platform.endsAtLabel"),
        t(locale, "platform.durationMinutes"),
        t(locale, "common.status"),
        t(locale, "common.actions"),
      ]}
      empty={t(locale, "platform.emptyWindows")}
      rows={rows.map((row) => [
        placeName(row, locale),
        formatDateTime(row.startsAt, locale),
        formatDateTime(row.endsAt, locale),
        String(row.durationMinutes ?? "—"),
        <StatusBadge key={`${row.id}-s`} status={row.status} locale={locale} />,
        row.status === "SUBMITTED" ? (
          <MutationForm
            key={`${row.id}-c`}
            action={cancel.bind(null, row.id)}
            locale={locale}
            blockDuringFreeze
          >
            <SubmitButton locale={locale} variant="ghost" size="sm">
              {t(locale, "common.cancel")}
            </SubmitButton>
          </MutationForm>
        ) : (
          "—"
        ),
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

  const { organizationId, facilityId, productionLineId, status } = await searchParams;
  const upcoming = status !== "CANCELLED";
  const filters = { organizationId, upcoming, status: upcoming ? undefined : "CANCELLED" };
  const [organizations, cip, changeover, facilities, lines] = await Promise.all([
    query((token) => listOrganizations(token)),
    query((token) => listCipWindows(token, filters)),
    query((token) => listChangeoverWindows(token, filters)),
    organizationId ? query((token) => listFacilities(token, organizationId)) : Promise.resolve(null),
    facilityId ? query((token) => listProductionLines(token, facilityId)) : Promise.resolve(null),
  ]);
  if (!cip.ok) return <PageFailure locale={locale} error={cip.error} />;
  if (!changeover.ok) return <PageFailure locale={locale} error={changeover.error} />;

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
        {canFile && organizationId ? (
          <div className="grid gap-4">
            <Suspense>
              <ScheduleScope
                locale={locale}
                facilities={facilities?.ok ? facilities.data : []}
                lines={lines?.ok ? lines.data : []}
                facilityId={facilityId}
                productionLineId={productionLineId}
              />
            </Suspense>
          <div className="grid gap-4 lg:grid-cols-2">
            <MutationForm
              action={createCipWindowAction}
              locale={locale}
              className="card grid gap-3 p-5"
              blockDuringFreeze
              successKey="platform.windowFiled"
            >
              <h2 className="ui-section-title">{t(locale, "platform.fileCip")}</h2>
              <input type="hidden" name="organizationId" value={organizationId} />
              <input type="hidden" name="facilityId" value={facilityId ?? ""} />
              <input type="hidden" name="productionLineId" value={productionLineId ?? ""} />
              <Field label={t(locale, "platform.startsAt")}>
                <DateField locale={locale} mode="datetime" name="startsAt" required />
              </Field>
              <Field label={t(locale, "platform.durationMinutes")}>
                <input className="field" type="number" name="durationMinutes" min={15} max={4320} required />
              </Field>
              <Field label={t(locale, "common.notes")}>
                <textarea className="field" name="notes" rows={3} />
              </Field>
              <SubmitButton locale={locale}>{t(locale, "platform.fileWindow")}</SubmitButton>
            </MutationForm>
            <MutationForm
              action={createChangeoverWindowAction}
              locale={locale}
              className="card grid gap-3 p-5"
              blockDuringFreeze
              successKey="platform.windowFiled"
            >
              <h2 className="ui-section-title">{t(locale, "platform.fileChangeover")}</h2>
              <input type="hidden" name="organizationId" value={organizationId} />
              <input type="hidden" name="facilityId" value={facilityId ?? ""} />
              <input type="hidden" name="productionLineId" value={productionLineId ?? ""} />
              <Field label={t(locale, "platform.startsAt")}>
                <DateField locale={locale} mode="datetime" name="startsAt" required />
              </Field>
              <Field label={t(locale, "platform.durationMinutes")}>
                <input className="field" type="number" name="durationMinutes" min={15} max={4320} required />
              </Field>
              <Field label={t(locale, "common.notes")}>
                <textarea className="field" name="notes" rows={3} />
              </Field>
              <SubmitButton locale={locale}>{t(locale, "platform.fileWindow")}</SubmitButton>
            </MutationForm>
          </div>
          </div>
        ) : (
          <p className="ui-section-desc">{t(locale, "platform.fileHint")}</p>
        )}
        <h2 className="ui-section-title mt-6">{t(locale, "platform.cip")}</h2>
        <WindowTable locale={locale} rows={cip.data} cancel={cancelCipWindowAction} />
        <h2 className="ui-section-title mt-6">{t(locale, "platform.changeover")}</h2>
        <WindowTable locale={locale} rows={changeover.data} cancel={cancelChangeoverWindowAction} />
      </PageListShell>
    </>
  );
}
