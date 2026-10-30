import {
  cancelChangeoverWindowAction,
  cancelCipWindowAction,
} from "@/lib/actions/platform";
import { getChangeoverWindow, getCipWindow } from "@/lib/api/platform";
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
import { canReadSchedules, canSubmitSchedules } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";

export async function ScheduleWindowRecord({
  id,
  kind,
}: {
  id: string;
  kind: "cip" | "changeover";
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canReadSchedules(user)) return <ForbiddenState locale={locale} />;

  const record = await queryRecord((token) =>
    kind === "cip" ? getCipWindow(token, id) : getChangeoverWindow(token, id),
  );
  if (!record.ok) return <PageFailure locale={locale} error={record.error} />;

  const row = record.data;
  const submitted = (row.status ?? "").toUpperCase() === "SUBMITTED";
  const canCancel = submitted && canSubmitSchedules(user);
  const cancel = kind === "cip" ? cancelCipWindowAction : cancelChangeoverWindowAction;
  const line = row.productionLine;

  return (
    <>
      <PageHeader
        locale={locale}
        title={kind === "cip" ? t(locale, "platform.cip") : t(locale, "platform.changeover")}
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
              <DetailField label={t(locale, "ops.notes")} value={row.notes} />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "common.status")}>
            {canCancel ? (
              <MutationForm action={cancel.bind(null, row.id)} locale={locale}>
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
