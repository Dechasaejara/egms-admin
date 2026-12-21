import "server-only";

import { notFound } from "next/navigation";
import type { AuthUser, Broadcast, BroadcastOptions, Organization } from "@/lib/api/types";
import { canManageBroadcasts } from "@/lib/auth/permissions";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import {
  cancelBroadcastAction,
  endBroadcastAction,
  publishBroadcastAction,
  updateBroadcastAction,
} from "@/lib/actions/platform";
import {
  getBroadcastForFeature,
  getBroadcastOptionsForFeature,
} from "@/features/broadcasts/api";
import { BroadcastForm } from "@/features/broadcasts/forms/BroadcastForm";
import { BROADCAST_OPEN_STATUSES } from "@/features/broadcasts/schemas";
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
import { formatDateTime } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord, type FeatureResult, type QueryResult } from "@/lib/query";

type BroadcastDetailModel = {
  row: Broadcast;
  options: QueryResult<BroadcastOptions>;
  organizations: Organization[];
};

async function loadBroadcastDetailModel(
  actor: AuthUser,
  id: string,
): Promise<FeatureResult<BroadcastDetailModel>> {
  if (!canManageBroadcasts(actor)) return { kind: "forbidden" };

  const [broadcast, options, organizations] = await Promise.all([
    queryRecord((token) => getBroadcastForFeature(token, id)),
    query((token) => getBroadcastOptionsForFeature(token)),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
  if (!broadcast.ok) {
    if (broadcast.error.status === 404) notFound();
    return { kind: "error", error: broadcast.error };
  }

  return {
    kind: "ok",
    data: {
      row: broadcast.data,
      options,
      organizations: organizations.ok ? organizations.data : [],
    },
  };
}

export async function BroadcastDetailPage({
  locale,
  actor,
  broadcastId,
}: {
  locale: Locale;
  actor: AuthUser;
  broadcastId: string;
}) {
  const model = await loadBroadcastDetailModel(actor, broadcastId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { row, options, organizations } = model.data;
  const status = (row.status ?? "").toUpperCase();
  const open = (BROADCAST_OPEN_STATUSES as readonly string[]).includes(status);

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.title}
        status={row.status}
        description={row.message}
      />
      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField label={t(locale, "platform.mode")} value={row.mode} />
                <DetailField
                  label={t(locale, "platform.audience")}
                  value={row.audience}
                />
                <DetailField
                  label={t(locale, "platform.startsAt")}
                  value={formatDateTime(row.startsAt, locale)}
                />
                <DetailField
                  label={t(locale, "platform.endsAtLabel")}
                  value={formatDateTime(row.endsAt, locale)}
                />
                <DetailField
                  label={t(locale, "platform.notified")}
                  value={String(row.notifiedCount ?? "—")}
                />
              </DetailFieldGrid>
            </DetailPanel>
            {status === "DRAFT" ? (
              options.ok ? (
                <DetailPanel title={t(locale, "grid.edit")}>
                  <BroadcastForm
                    locale={locale}
                    options={options.data}
                    organizations={organizations}
                    broadcast={row}
                    action={updateBroadcastAction.bind(null, broadcastId)}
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
              <MutationForm
                action={publishBroadcastAction.bind(null, broadcastId)}
                locale={locale}
                allowDuringFreeze
              >
                <SubmitButton locale={locale}>
                  {t(locale, "platform.publish")}
                </SubmitButton>
              </MutationForm>
            ) : null}
            {open && (status === "SCHEDULED" || status === "ACTIVE") ? (
              <MutationForm
                action={endBroadcastAction.bind(null, broadcastId)}
                locale={locale}
                allowDuringFreeze
              >
                <SubmitButton locale={locale} variant="secondary">
                  {t(locale, "platform.endBroadcast")}
                </SubmitButton>
              </MutationForm>
            ) : null}
            {open ? (
              <MutationForm
                action={cancelBroadcastAction.bind(null, broadcastId)}
                locale={locale}
                allowDuringFreeze
              >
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
