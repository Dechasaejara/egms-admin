import { notFound } from "next/navigation";
import {
  cancelBroadcastAction,
  endBroadcastAction,
  publishBroadcastAction,
  updateBroadcastAction,
} from "@/lib/actions/platform";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { getBroadcast, getBroadcastOptions } from "@/lib/api/platform";
import { BroadcastForm } from "@/components/platform/BroadcastForm";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { canManageBroadcasts } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function BroadcastDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canManageBroadcasts(user)) return <ForbiddenState locale={locale} />;

    const [broadcast, options, organizations] = await Promise.all([
    queryRecord((token) => getBroadcast(token, id)),
    query((token) => getBroadcastOptions(token)),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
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
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField label={t(locale, "platform.mode")} value={row.mode} />
                <DetailField label={t(locale, "platform.audience")} value={row.audience} />
                <DetailField label={t(locale, "platform.startsAt")} value={formatDateTime(row.startsAt, locale)} />
                <DetailField label={t(locale, "platform.endsAtLabel")} value={formatDateTime(row.endsAt, locale)} />
                <DetailField label={t(locale, "platform.notified")} value={String(row.notifiedCount ?? "—")} />
              </DetailFieldGrid>
            </DetailPanel>
            {status === "DRAFT" ? (
              options.ok ? (
                <DetailPanel title={t(locale, "grid.edit")}>
                  <BroadcastForm
                    locale={locale}
                    options={options.data}
                    organizations={organizations.ok ? organizations.data : []}
                    broadcast={row}
                    action={updateBroadcastAction.bind(null, id)}
                    submitLabel={t(locale, "common.save")}
                  />
                </DetailPanel>
              ) : (
                <SectionFailure locale={locale} error={options.error} />
              )
            ) : null}
          </>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "common.status")}>
            {open && status === "DRAFT" ? (
              <MutationForm action={publishBroadcastAction.bind(null, id)} locale={locale} allowDuringFreeze>
                <SubmitButton locale={locale}>{t(locale, "platform.publish")}</SubmitButton>
              </MutationForm>
            ) : null}
            {open && (status === "SCHEDULED" || status === "ACTIVE") ? (
              <MutationForm action={endBroadcastAction.bind(null, id)} locale={locale} allowDuringFreeze>
                <SubmitButton locale={locale} variant="secondary">
                  {t(locale, "platform.endBroadcast")}
                </SubmitButton>
              </MutationForm>
            ) : null}
            {open ? (
              <MutationForm action={cancelBroadcastAction.bind(null, id)} locale={locale} allowDuringFreeze>
                <SubmitButton locale={locale} variant="danger">
                  {t(locale, "platform.cancelBroadcast")}
                </SubmitButton>
              </MutationForm>
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
