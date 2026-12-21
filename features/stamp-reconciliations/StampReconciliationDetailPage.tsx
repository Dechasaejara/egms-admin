import "server-only";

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
import { Field } from "@/components/ui/Bilingual";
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

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.periodKey ?? reconciliationId.slice(0, 8)}
        status={row.status}
        description={t(locale, "ops.reconciliationsBody")}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "ops.period")} value={row.periodKey} />
              <DetailField
                label={t(locale, "ops.declaredIssued")}
                value={row.declaredIssued ?? "—"}
              />
              <DetailField label={t(locale, "ops.used")} value={row.used ?? "—"} />
              <DetailField
                label={t(locale, "ops.returned")}
                value={row.returned ?? "—"}
              />
              <DetailField
                label={t(locale, "ops.destroyed")}
                value={row.destroyed ?? "—"}
              />
              <DetailField
                label={t(locale, "ops.outstanding")}
                value={row.outstanding ?? "—"}
              />
              <DetailField
                label={t(locale, "ops.variance")}
                value={row.variance ?? "—"}
              />
              <DetailField
                label={t(locale, "common.organization")}
                value={row.organizationId}
                mono
              />
              <DetailField label={t(locale, "ops.notes")} value={row.notes} />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "ops.review")}>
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
          </LifecycleAside>
        }
      />
    </>
  );
}
