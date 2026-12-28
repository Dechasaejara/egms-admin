import "server-only";

import Link from "next/link";
import { notFound } from "next/navigation";
import type { AuthUser, EdgeGateway } from "@/lib/api/types";
import {
  canManageFactoryDevice,
  canReadFactoryDevice,
} from "@/lib/auth/permissions";
import {
  getEdgeGatewayForFeature,
  listEdgeGatewaysLookupForFeature,
} from "@/features/edge/api";
import {
  activateGatewayAction,
  rotateGatewayKeyAction,
  suspendGatewayAction,
} from "@/lib/actions/operations";
import { edgeListHref } from "@/features/edge/schemas";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
} from "@dechasaejara/react";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { formatDate, titleCase } from "@/lib/format";
import { edgeGatewayActions } from "@/features/workflows/workflow";
import { t, type Locale } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, queryRecord, type FeatureResult } from "@/lib/query";

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

async function loadEdgeGatewayDetailModel(
  actor: AuthUser,
  id: string,
  organizationIdParam?: string,
): Promise<FeatureResult<EdgeGateway>> {
  if (!canReadFactoryDevice(actor)) return { kind: "forbidden" };

  if (canManageFactoryDevice(actor)) {
    const record = await queryRecord((token) =>
      getEdgeGatewayForFeature(token, id),
    );
    if (!record.ok) return { kind: "error", error: record.error };
    return { kind: "ok", data: record.data };
  }

  const organizationId =
    actor.organizationId || (await resolveOrganizationScope(organizationIdParam));
  if (!organizationId) notFound();
  const rows = await query((token) =>
    listEdgeGatewaysLookupForFeature(token, organizationId),
  );
  if (!rows.ok) return { kind: "error", error: rows.error };
  const found = rows.data.find((item) => item.id === id);
  if (!found) notFound();
  return { kind: "ok", data: found };
}

export async function EdgeGatewayDetailPage({
  locale,
  actor,
  gatewayId,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  gatewayId: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadEdgeGatewayDetailModel(
    actor,
    gatewayId,
    one(params.organizationId),
  );
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const row = model.data;
  const canManage = canManageFactoryDevice(actor);
  const gatewayActions = edgeGatewayActions(row.status);
  const orgScope =
    one(params.organizationId) ?? actor.organizationId ?? row.organizationId ?? "";
  const listHref = edgeListHref({ organizationId: orgScope || undefined });
  const entityCode = row.gatewayCode ?? gatewayId.slice(0, 8);
  const title = row.gatewayCode ?? gatewayId.slice(0, 8);

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref={listHref}
        parentLabel={t(locale, "nav.edgeGateways")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="shield"
        ariaLabel={t(locale, "common.entitySummary")}
        title={title}
        subtitle={t(locale, "ops.edgeBody")}
        status={row.status}
        meta={[
          {
            id: "code",
            label: t(locale, "ops.gatewayCode"),
            value: row.gatewayCode,
            icon: "uid",
            mono: true,
          },
          {
            id: "serial",
            label: t(locale, "ops.hardwareSerial"),
            value: row.hardwareSerial,
            icon: "record",
            mono: true,
          },
          {
            id: "facility",
            label: t(locale, "common.facility"),
            value: row.facilityId ? (
              <Link href={`/facilities/${row.facilityId}`} className="ui-link font-mono">
                {row.facilityId}
              </Link>
            ) : (
              "—"
            ),
            icon: "facility",
            mono: Boolean(row.facilityId),
          },
          {
            id: "mode",
            label: t(locale, "ops.mode"),
            value: row.operatingMode ? titleCase(row.operatingMode) : undefined,
            icon: "line",
          },
          {
            id: "last-seen",
            label: t(locale, "ops.lastSeen"),
            value: formatDate(row.lastSeenAt, locale),
            icon: "calendar",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="edge-gateway-overview"
            title={t(locale, "detail.overview")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "detail.overview")}
                  description={t(locale, "ops.edgeBody")}
                  icon="shield"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="uid"
                      label={t(locale, "ops.gatewayCode")}
                      value={row.gatewayCode}
                      mono
                    />
                    <DetailField
                      icon="record"
                      label={t(locale, "ops.hardwareSerial")}
                      value={row.hardwareSerial}
                      mono
                    />
                    <DetailField
                      icon="facility"
                      label={t(locale, "common.facility")}
                      value={
                        row.facilityId ? (
                          <Link
                            href={`/facilities/${row.facilityId}`}
                            className="ui-link font-mono"
                          >
                            {row.facilityId}
                          </Link>
                        ) : (
                          "—"
                        )
                      }
                    />
                    <DetailField
                      icon="calendar"
                      label={t(locale, "ops.lastSeen")}
                      value={formatDate(row.lastSeenAt, locale)}
                    />
                    <DetailField
                      icon="line"
                      label={t(locale, "ops.mode")}
                      value={row.operatingMode ? titleCase(row.operatingMode) : "—"}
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
                  {canManage ? (
                    <>
                      <p className="mb-3 text-sm text-ink-soft">
                        {t(locale, "ops.edgeKeyRotateHint")}
                      </p>
                      <MutationForm
                        action={rotateGatewayKeyAction.bind(null, row.id)}
                        locale={locale}
                      >
                        <SubmitButton locale={locale} variant="secondary">
                          {t(locale, "ops.rotateKey")}
                        </SubmitButton>
                      </MutationForm>
                      {gatewayActions.suspend ? (
                        <MutationForm
                          action={suspendGatewayAction.bind(null, row.id)}
                          locale={locale}
                        >
                          <SubmitButton locale={locale} variant="secondary">
                            {t(locale, "ops.suspend")}
                          </SubmitButton>
                        </MutationForm>
                      ) : null}
                      {gatewayActions.activate ? (
                        <MutationForm
                          action={activateGatewayAction.bind(null, row.id)}
                          locale={locale}
                        >
                          <SubmitButton locale={locale}>
                            {t(locale, "ops.activate")}
                          </SubmitButton>
                        </MutationForm>
                      ) : null}
                    </>
                  ) : (
                    <p className="text-sm text-ink-soft">{t(locale, "ops.taxReadOnly")}</p>
                  )}
                </DetailLifecyclePanel>
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}