import { notFound } from "next/navigation";
import {
  acknowledgeReconciliationAction,
  resolveReconciliationAction,
} from "@/lib/actions/operations";
import {
  listOrganizationStampReconciliations,
  listStampReconciliations,
} from "@/lib/api/stamp-reconciliations";
import type { StampReconciliation } from "@/lib/api/types";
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
import {
  canApproveStampReconciliation,
  canReadStampReconciliation,
} from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function StampReconciliationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadStampReconciliation(user)) return <ForbiddenState locale={locale} />;

    const queryParams = await searchParams;
  const national = canApproveStampReconciliation(user);
  let row: StampReconciliation | undefined;

  if (national) {
    const rows = await query((token) => listStampReconciliations(token));
    if (!rows.ok) return <PageFailure locale={locale} error={rows.error} />;
    row = rows.data.find((item) => item.id === id);
  } else {
    const organizationId =
      user.organizationId || (await resolveOrganizationScope(queryParams.organizationId));
    if (!organizationId) notFound();
    const rows = await query((token) =>
      listOrganizationStampReconciliations(token, organizationId),
    );
    if (!rows.ok) return <PageFailure locale={locale} error={rows.error} />;
    row = rows.data.find((item) => item.id === id);
  }
  if (!row) notFound();

  const closed = (row.status ?? "").toUpperCase() === "CLOSED";
  const canReview = national && !closed;

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.periodKey ?? id.slice(0, 8)}
        status={row.status}
        description={t(locale, "ops.reconciliationsBody")}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "ops.period")} value={row.periodKey} />
              <DetailField label={t(locale, "ops.declaredIssued")} value={row.declaredIssued ?? "—"} />
              <DetailField label={t(locale, "ops.used")} value={row.used ?? "—"} />
              <DetailField label={t(locale, "ops.returned")} value={row.returned ?? "—"} />
              <DetailField label={t(locale, "ops.destroyed")} value={row.destroyed ?? "—"} />
              <DetailField label={t(locale, "ops.outstanding")} value={row.outstanding ?? "—"} />
              <DetailField label={t(locale, "ops.variance")} value={row.variance ?? "—"} />
              <DetailField label={t(locale, "common.organization")} value={row.organizationId} mono />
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
