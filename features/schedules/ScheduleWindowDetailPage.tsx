import "server-only";

import Link from "next/link";

import type { AuthUser } from "@/lib/api/types";
import {
  cancelCipWindowAction,
  cancelMaintenanceWindowAction,
  setCipWindowRecurrenceAction,
  setMaintenanceWindowRecurrenceAction,
} from "@/lib/actions/platform";
import {
  getCipWindowForFeature,
  getMaintenanceWindowForFeature,
} from "@/features/schedules/api";
import { ScheduleRecurrenceFields } from "@/features/schedules/forms/ScheduleRecurrenceFields";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import {
  canReadCipWindows,
  canReadMaintenanceWindows,
  canSubmitCipWindows,
  canSubmitMaintenanceWindows,
} from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { queryRecord } from "@/lib/query";

function recurrenceLabel(
  locale: Locale,
  row: { recurrence?: string; intervalDays?: number | null },
) {
  const code = (row.recurrence ?? "ONCE").toUpperCase();
  const key = `platform.recurrence${code}` as "platform.recurrenceONCE";
  const base = t(locale, key);
  if (code === "EVERY_N_DAYS" && row.intervalDays) {
    return `${base} (${row.intervalDays})`;
  }
  return base;
}

export async function ScheduleWindowDetailPage({
  locale,
  actor,
  id,
  kind,
}: {
  locale: Locale;
  actor: AuthUser;
  id: string;
  kind: "cip" | "maintenance";
}) {
  const canRead =
    kind === "cip" ? canReadCipWindows(actor) : canReadMaintenanceWindows(actor);
  if (!canRead) return <ForbiddenState locale={locale} />;

  const record = await queryRecord((token) =>
    kind === "cip"
      ? getCipWindowForFeature(token, id)
      : getMaintenanceWindowForFeature(token, id),
  );
  if (!record.ok) return <PageFailure locale={locale} error={record.error} />;

  const row = record.data;
  const submitted = (row.status ?? "").toUpperCase() === "SUBMITTED";
  const canSubmit =
    kind === "cip"
      ? canSubmitCipWindows(actor)
      : canSubmitMaintenanceWindows(actor);
  const canCancel = submitted && canSubmit;
  const canRecurrence = submitted && canSubmit;
  const cancel =
    kind === "cip" ? cancelCipWindowAction : cancelMaintenanceWindowAction;
  const setRecurrence =
    kind === "cip"
      ? setCipWindowRecurrenceAction
      : setMaintenanceWindowRecurrenceAction;
  const line = row.productionLine;
  const kindTitle =
    kind === "cip"
      ? t(locale, "platform.cip")
      : t(locale, "platform.maintenance");
  const lineLabel = line
    ? locale === "am"
      ? line.nameAm || line.nameEn || line.name
      : line.nameEn || line.name
    : undefined;
  const heroTitle = lineLabel ? `${kindTitle} · ${lineLabel}` : kindTitle;
  const entityCode = id.length > 12 ? `${id.slice(0, 8)}…` : id;

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/schedules"
        parentLabel={t(locale, "nav.schedules")}
        currentLabel={heroTitle}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="calendar"
        ariaLabel={t(locale, "common.entitySummary")}
        title={kindTitle}
        subtitle={t(locale, "platform.schedulesBody")}
        status={row.status}
        meta={[
          {
            id: "starts",
            label: t(locale, "platform.startsAt"),
            value: formatDateTime(row.startsAt, locale),
            icon: "calendar",
          },
          {
            id: "ends",
            label: t(locale, "platform.endsAtLabel"),
            value: formatDateTime(row.endsAt, locale),
            icon: "calendar",
          },
          {
            id: "duration",
            label: t(locale, "platform.durationMinutes"),
            value:
              row.durationMinutes !== undefined && row.durationMinutes !== null
                ? String(row.durationMinutes)
                : undefined,
            icon: "record",
          },
          {
            id: "line",
            label: t(locale, "platform.productionLine"),
            value: line ? (
              <BilingualName
                en={line.nameEn || line.name}
                am={line.nameAm}
                locale={locale}
              />
            ) : row.productionLineId,
            icon: "line",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "starts",
            label: t(locale, "platform.startsAt"),
            value: formatDateTime(row.startsAt, locale) || "—",
            tone: "primary",
            icon: "calendar",
            tabId: "schedule-window-overview",
          },
          {
            id: "ends",
            label: t(locale, "platform.endsAtLabel"),
            value: formatDateTime(row.endsAt, locale) || "—",
            tone: "blue",
            icon: "calendar",
          },
          {
            id: "duration",
            label: t(locale, "platform.durationMinutes"),
            value: row.durationMinutes ?? "—",
            tone: "teal",
            icon: "record",
          },
          {
            id: "recurrence",
            label: t(locale, "platform.recurrence"),
            value: recurrenceLabel(locale, row),
            tone: "gold",
            icon: "refresh",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="schedule-window-overview"
            title={t(locale, "platform.schedulesTitle")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "platform.schedulesTitle")}
                  description={t(locale, "platform.schedulesBody")}
                  icon="calendar"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="org"
                      label={t(locale, "common.organization")}
                      value={
                        row.organization ? (
                          <BilingualName
                            en={row.organization.legalNameEn}
                            am={row.organization.legalNameAm}
                            locale={locale}
                          />
                        ) : (
                          row.organizationId
                        )
                      }
                      mono={!row.organization}
                    />
                    <DetailField
                      icon="facility"
                      label={t(locale, "common.facility")}
                      value={
                        row.facility ? (
                          <BilingualName
                            en={row.facility.nameEn}
                            am={row.facility.nameAm}
                            locale={locale}
                          />
                        ) : (
                          row.facilityId
                        )
                      }
                    />
                    <DetailField
                      icon="line"
                      label={t(locale, "platform.productionLine")}
                      value={
                        line ? (
                          <BilingualName
                            en={line.nameEn || line.name}
                            am={line.nameAm}
                            locale={locale}
                          />
                        ) : (
                          row.productionLineId
                        )
                      }
                    />
                    <DetailField
                      icon="calendar"
                      label={t(locale, "platform.startsAt")}
                      value={formatDateTime(row.startsAt, locale)}
                    />
                    <DetailField
                      icon="calendar"
                      label={t(locale, "platform.endsAtLabel")}
                      value={formatDateTime(row.endsAt, locale)}
                    />
                    <DetailField
                      icon="record"
                      label={t(locale, "platform.durationMinutes")}
                      value={row.durationMinutes ?? "—"}
                    />
                    <DetailField
                      icon="refresh"
                      label={t(locale, "platform.recurrence")}
                      value={recurrenceLabel(locale, row)}
                    />
                    <DetailField
                      icon="audit"
                      label={t(locale, "ops.notes")}
                      value={row.notes}
                    />
                  </DetailFieldGrid>
                </DetailOverviewCard>
              }
              lifecycle={
                <DetailLifecyclePanel
                  locale={locale}
                  title={t(locale, "common.status")}
                  description={t(locale, "common.lifecycleHint")}
                  status={row.status}
                  statusMessage={
                    <>
                      {t(locale, "common.statusCurrently")}{" "}
                      <strong>{row.status ?? "—"}</strong>
                    </>
                  }
                >
                  {canRecurrence ? (
                    <MutationForm
                      action={setRecurrence.bind(null, row.id)}
                      locale={locale}
                      className="grid gap-3"
                      blockDuringFreeze
                      successKey="platform.recurrenceSaved"
                    >
                      <ScheduleRecurrenceFields
                        locale={locale}
                        defaultRecurrence={row.recurrence}
                        defaultIntervalDays={row.intervalDays}
                      />
                      <SubmitButton locale={locale} variant="secondary">
                        {t(locale, "platform.saveRecurrence")}
                      </SubmitButton>
                    </MutationForm>
                  ) : null}
                  {canCancel ? (
                    <MutationForm
                      action={cancel.bind(null, row.id)}
                      locale={locale}
                      blockDuringFreeze
                    >
                      <SubmitButton locale={locale} variant="danger">
                        {t(locale, "common.cancel")}
                      </SubmitButton>
                    </MutationForm>
                  ) : null}
                </DetailLifecyclePanel>
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}