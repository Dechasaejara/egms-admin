import { notFound } from "next/navigation";
import {
  cancelBroadcastAction,
  endBroadcastAction,
  publishBroadcastAction,
  updateBroadcastAction,
} from "@/lib/actions/platform";
import { getBroadcast } from "@/lib/api/platform";
import { Field } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canManageBroadcasts } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { isoToAddisLocal } from "@/lib/datetime";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";

export default async function BroadcastDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canManageBroadcasts(user)) return <ForbiddenState locale={locale} />;

  const { id } = await params;
  const broadcast = await queryRecord((token) => getBroadcast(token, id));
  if (!broadcast.ok) {
    if (broadcast.error.status === 404) notFound();
    return <PageFailure locale={locale} error={broadcast.error} />;
  }
  const row = broadcast.data;
  const status = (row.status ?? "").toUpperCase();
  const open = status === "DRAFT" || status === "SCHEDULED" || status === "ACTIVE";

  return (
    <>
      <PageHeader locale={locale} title={row.title} status={row.status} description={row.message} />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "platform.mode")} value={row.mode} />
              <DetailField label={t(locale, "platform.audience")} value={row.audience} />
              <DetailField label={t(locale, "platform.startsAt")} value={formatDateTime(row.startsAt, locale)} />
              <DetailField label={t(locale, "platform.endsAtLabel")} value={formatDateTime(row.endsAt, locale)} />
              <DetailField label={t(locale, "platform.notified")} value={String(row.notifiedCount ?? "—")} />
            </DetailFieldGrid>
            {status === "DRAFT" ? (
              <MutationForm
                action={updateBroadcastAction.bind(null, id)}
                locale={locale}
                className="mt-4 grid gap-3"
                allowDuringFreeze
                successKey="platform.broadcastSaved"
              >
                <Field label={t(locale, "common.name")}>
                  <input className="field" name="title" defaultValue={row.title} required />
                </Field>
                <Field label={t(locale, "platform.message")}>
                  <textarea className="field" name="message" defaultValue={row.message} required rows={4} />
                </Field>
                <input type="hidden" name="mode" value={row.mode} />
                <input type="hidden" name="audience" value={row.audience} />
                <Field label={t(locale, "platform.startsAt")}>
                  <DateField
                    locale={locale}
                    mode="datetime"
                    name="startsAt"
                    defaultValue={isoToAddisLocal(row.startsAt)}
                    required
                  />
                </Field>
                <Field label={t(locale, "platform.durationMinutes")}>
                  <input
                    className="field"
                    type="number"
                    name="durationMinutes"
                    min={15}
                    defaultValue={row.durationMinutes ?? ""}
                  />
                </Field>
                <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
              </MutationForm>
            ) : null}
          </DetailPanel>
        }
        aside={
          open ? (
            <div className="grid gap-3">
              {status === "DRAFT" ? (
                <MutationForm action={publishBroadcastAction.bind(null, id)} locale={locale} allowDuringFreeze>
                  <SubmitButton locale={locale}>{t(locale, "platform.publish")}</SubmitButton>
                </MutationForm>
              ) : null}
              {status === "SCHEDULED" || status === "ACTIVE" ? (
                <MutationForm action={endBroadcastAction.bind(null, id)} locale={locale} allowDuringFreeze>
                  <SubmitButton locale={locale} variant="secondary">
                    {t(locale, "platform.endBroadcast")}
                  </SubmitButton>
                </MutationForm>
              ) : null}
              <MutationForm action={cancelBroadcastAction.bind(null, id)} locale={locale} allowDuringFreeze>
                <SubmitButton locale={locale} variant="danger">
                  {t(locale, "platform.cancelBroadcast")}
                </SubmitButton>
              </MutationForm>
            </div>
          ) : null
        }
      />
    </>
  );
}
