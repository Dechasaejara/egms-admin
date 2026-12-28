import "server-only";

import Link from "next/link";

import { notFound } from "next/navigation";
import type { AuthUser, StampReconciliation } from "@/lib/api/types";
import {
  canApproveStampReconciliation,
  canReadStampReconciliation,
} from "@/lib/auth/permissions";
import { getStampReconciliationForFeature } from "@/features/stamp-reconciliations/api";
import { STAMP_RECONCILIATION_CLOSED_STATUS } from "@/features/stamp-reconciliations/schemas";
import {
  acknowledgeReconciliationAction,
  resolveReconciliationAction,
} from "@/lib/actions/operations";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import { Field } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, type FeatureResult } from "@/lib/query";

async function loadStampReconciliationDetailModel(
  actor: AuthUser,
  id: string,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<StampReconciliation> | { kind: "missing" }> {
  if (!canReadStampReconciliation(actor)) return { kind: "forbidden" };

  const national = canApproveStampReconciliation(actor);
  const organizationId = national
    ? undefined
    : actor.organizationId ||
      (await resolveOrganizationScope(
        Array.isArray(params.organizationId)
          ? params.organizationId[0]
          : params.organizationId,
      ));

  if (!national && !organizationId) return { kind: "missing" };

  const row = await query((token) =>
    getStampReconciliationForFeature(token, id, {
      national,
      organizationId,
    }),
  );
  if (!row.ok) return { kind: "error", error: row.error };
  if (!row.data) return { kind: "missing" };
  return { kind: "ok", data: row.data };
}

export async function StampReconciliationDetailPage({
  locale,
  actor,
  reconciliationId,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  reconciliationId: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadStampReconciliationDetailModel(
    actor,
    reconciliationId,
    params,
  );
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "missing") notFound();
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const row = model.data;
  const closed =
    (row.status ?? "").toUpperCase() === STAMP_RECONCILIATION_CLOSED_STATUS;
  const canReview = canApproveStampReconciliation(actor) && !closed;
  const title = row.periodKey ?? reconciliationId.slice(0, 8);
  const entityCode = row.periodKey ?? reconciliationId.slice(0, 8);

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/stamp-reconciliations"
        parentLabel={t(locale, "nav.stampVariance")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="stamp"
        ariaLabel={t(locale, "common.entitySummary")}
        title={title}
        subtitle={t(locale, "ops.reconciliationsBody")}
        status={row.status}
        meta={[
          {
            id: "period",
            label: t(locale, "ops.period"),
            value: row.periodKey,
            icon: "calendar",
          },
          {
            id: "variance",
            label: t(locale, "ops.variance"),
            value: row.variance ?? undefined,
            icon: "stamp",
          },
          {
            id: "outstanding",
            label: t(locale, "ops.outstanding"),
            value: row.outstanding ?? undefined,
            icon: "inventory",
          },
          {
            id: "org",
            label: t(locale, "common.organization"),
            value: row.organizationId,
            icon: "org",
            mono: true,
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "variance",
            label: t(locale, "ops.variance"),
            value: row.variance ?? "—",
            tone: "primary",
            icon: "stamp",
            tabId: "reconciliation-overview",
          },
          {
            id: "outstanding",
            label: t(locale, "ops.outstanding"),
            value: row.outstanding ?? "—",
            tone: "blue",
            icon: "inventory",
            tabId: "reconciliation-overview",
          },
          {
            id: "issued",
            label: t(locale, "ops.declaredIssued"),
            value: row.declaredIssued ?? "—",
            tone: "gold",
            icon: "record",
            tabId: "reconciliation-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="reconciliation-overview"
            title={t(locale, "ops.reconciliationOverviewTitle")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "ops.reconciliationOverviewTitle")}
                  description={t(locale, "ops.reconciliationOverviewHint")}
                  icon="stamp"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="calendar"
                      label={t(locale, "ops.period")}
                      value={row.periodKey}
                    />
                    <DetailField
                      icon="record"
                      label={t(locale, "ops.declaredIssued")}
                      value={row.declaredIssued ?? "—"}
                    />
                    <DetailField
                      icon="stamp"
                      label={t(locale, "ops.used")}
                      value={row.used ?? "—"}
                    />
                    <DetailField
                      icon="refresh"
                      label={t(locale, "ops.returned")}
                      value={row.returned ?? "—"}
                    />
                    <DetailField
                      icon="shield"
                      label={t(locale, "ops.destroyed")}
                      value={row.destroyed ?? "—"}
                    />
                    <DetailField
                      icon="inventory"
                      label={t(locale, "ops.outstanding")}
                      value={row.outstanding ?? "—"}
                    />
                    <DetailField
                      icon="stamp"
                      label={t(locale, "ops.variance")}
                      value={row.variance ?? "—"}
                    />
                    <DetailField
                      icon="org"
                      label={t(locale, "common.organization")}
                      value={row.organizationId}
                      mono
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
                  title={t(locale, "ops.reconciliationLifecycle")}
                  description={t(locale, "ops.reconciliationLifecycleHint")}
                  status={row.status}
                  statusMessage={
                    <>
                      {t(locale, "ops.reconciliationStatusCurrently")}{" "}
                      <strong>{titleCase(row.status ?? "")}</strong>
                    </>
                  }
                >
                  {canReview ? (
                    <>
                      <MutationForm
                        action={acknowledgeReconciliationAction.bind(null, row.id)}
                        locale={locale}
                        className="grid gap-4"
                      >
                        <Field label={t(locale, "ops.notes")}>
                          <input className="field" name="notes" autoComplete="off" />
                        </Field>
                        <SubmitButton locale={locale} variant="secondary">
                          {t(locale, "ops.acknowledge")}
                        </SubmitButton>
                      </MutationForm>
                      <MutationForm
                        action={resolveReconciliationAction.bind(null, row.id)}
                        locale={locale}
                        className="grid gap-4"
                      >
                        <Field label={t(locale, "common.reason")}>
                          <input className="field" name="notes" required autoComplete="off" />
                        </Field>
                        <SubmitButton locale={locale}>{t(locale, "ops.resolve")}</SubmitButton>
                      </MutationForm>
                    </>
                  ) : closed ? (
                    <p>{t(locale, "ops.closedHint")}</p>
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