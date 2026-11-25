import {
  cancelMaintenanceWindowAction,
  cancelCipWindowAction,
  setCipWindowRecurrenceAction,
  setMaintenanceWindowRecurrenceAction,
} from "@/lib/actions/platform";
import { getMaintenanceWindow, getCipWindow } from "@/lib/api/platform";
import { ScheduleRecurrenceFields } from "@/components/platform/ScheduleRecurrenceFields";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import {
  canReadCipWindows,
  canReadMaintenanceWindows,
  canSubmitCipWindows,
  canSubmitMaintenanceWindows,
} from "@/lib/auth/permissions";
import { requireAdminPortalSession } from "@/lib/dal";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";

function recurrenceLabel(locale: Awaited<ReturnType<typeof getLocale>>, row: { recurrence?: string; intervalDays?: number | null }) {
  const code = (row.recurrence ?? "ONCE").toUpperCase();
  const key = `platform.recurrence${code}` as "platform.recurrenceONCE";
  const base = t(locale, key);
  if (code === "EVERY_N_DAYS" && row.intervalDays) {
    return `${base} (${row.intervalDays})`;
  }
  return base;
}

export async function ScheduleWindowRecord({
  id,
  kind,
}: {
  id: string;
  kind: "cip" | "maintenance";
}) {
  const locale = await getLocale();
  const { user } = await requireAdminPortalSession();
  const canRead =
    kind === "cip" ? canReadCipWindows(user) : canReadMaintenanceWindows(user);
  if (!canRead) return <ForbiddenState locale={locale} />;

  const record = await queryRecord((token) =>
    kind === "cip" ? getCipWindow(token, id) : getMaintenanceWindow(token, id),
  );
  if (!record.ok) return <PageFailure locale={locale} error={record.error} />;

  const row = record.data;
  const submitted = (row.status ?? "").toUpperCase() === "SUBMITTED";
  const canSubmit =
    kind === "cip" ? canSubmitCipWindows(user) : canSubmitMaintenanceWindows(user);
  const canCancel = submitted && canSubmit;
  const canRecurrence = submitted && canSubmit;
  const cancel = kind === "cip" ? cancelCipWindowAction : cancelMaintenanceWindowAction;
  const setRecurrence =
    kind === "cip" ? setCipWindowRecurrenceAction : setMaintenanceWindowRecurrenceAction;
  const line = row.productionLine;

  return (
    <>
      <PageHeader
        locale={locale}
        title={kind === "cip" ? t(locale, "platform.cip") : t(locale, "platform.maintenance")}
        status={row.status}
        description={t(locale, "platform.schedulesBody")}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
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
                label={t(locale, "common.facility")}
                value={
                  row.facility ? (
                    <BilingualName en={row.facility.nameEn} am={row.facility.nameAm} locale={locale} />
                  ) : (
                    row.facilityId
                  )
                }
              />
              <DetailField
                label={t(locale, "platform.productionLine")}
                value={
                  line ? (
                    <BilingualName en={line.nameEn || line.name} am={line.nameAm} locale={locale} />
                  ) : (
                    row.productionLineId
                  )
                }
              />
              <DetailField label={t(locale, "platform.startsAt")} value={formatDateTime(row.startsAt, locale)} />
              <DetailField label={t(locale, "platform.endsAtLabel")} value={formatDateTime(row.endsAt, locale)} />
              <DetailField label={t(locale, "platform.durationMinutes")} value={row.durationMinutes ?? "—"} />
              <DetailField label={t(locale, "platform.recurrence")} value={recurrenceLabel(locale, row)} />
              <DetailField label={t(locale, "ops.notes")} value={row.notes} />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "common.status")}>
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
              <MutationForm action={cancel.bind(null, row.id)} locale={locale} blockDuringFreeze>
                <SubmitButton locale={locale} variant="danger">
                  {t(locale, "common.cancel")}
                </SubmitButton>
              </MutationForm>
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
