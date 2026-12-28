import "server-only";

import Link from "next/link";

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
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { formatDateTime, titleCase } from "@/lib/format";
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
  const entityCode = broadcastId.slice(0, 8);

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/broadcasts"
        parentLabel={t(locale, "nav.broadcasts")}
        currentLabel={row.title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="audit"
        ariaLabel={t(locale, "common.entitySummary")}
        title={row.title}
        subtitle={row.message}
        status={row.status}
        meta={[
          {
            id: "mode",
            label: t(locale, "platform.mode"),
            value: row.mode,
            icon: "record",
          },
          {
            id: "audience",
            label: t(locale, "platform.audience"),
            value: row.audience,
            icon: "org",
          },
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
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "status",
            label: t(locale, "common.status"),
            value: row.status ? titleCase(row.status) : "—",
            tone: "primary",
            icon: "shield",
            tabId: "broadcast-overview",
          },
          {
            id: "notified",
            label: t(locale, "platform.notified"),
            value: String(row.notifiedCount ?? "—"),
            tone: "blue",
            icon: "audit",
            tabId: "broadcast-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="broadcast-overview"
              title={t(locale, "detail.overview")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "detail.profile")}
                    description={t(locale, "platform.broadcastsBody")}
                    icon="audit"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="record"
                        label={t(locale, "platform.mode")}
                        value={row.mode}
                      />
                      <DetailField
                        icon="org"
                        label={t(locale, "platform.audience")}
                        value={row.audience}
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
                        icon="audit"
                        label={t(locale, "platform.notified")}
                        value={String(row.notifiedCount ?? "—")}
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "common.actions")}
                    description={t(locale, "common.lifecycleHint")}
                    status={row.status}
                    statusMessage={
                      <>
                        {t(locale, "common.statusCurrently")}{" "}
                        <strong>{titleCase(row.status ?? "")}</strong>
                      </>
                    }
                  >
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
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>
            {status === "DRAFT" ? (
              options.ok ? (
                <DetailPanel
                  id="broadcast-edit"
                  title={t(locale, "grid.edit")}
                  tabLabel={t(locale, "grid.edit")}
                  tabIcon="edit"
                >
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
      />
    </>
  );
}