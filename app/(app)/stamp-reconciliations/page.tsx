import Link from "next/link";
import {
  acknowledgeReconciliationAction,
  resolveReconciliationAction,
  runStampCloseAction,
} from "@/lib/actions/operations";
import { listStampReconciliations } from "@/lib/api/stamp-reconciliations";
import { Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canApproveStamps, hasAdminSystem } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function StampReconciliationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canApproveStamps(user)) return <ForbiddenState locale={locale} />;
  const { status } = await searchParams;
  const rows = await query((token) =>
    listStampReconciliations(token, { status: status || undefined }),
  );
  if (!rows.ok) return <PageFailure locale={locale} error={rows.error} />;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.reconciliationsTitle")}
        description={t(locale, "ops.reconciliationsBody")}
        actions={
          <Link
            href={status === "VARIANCE" ? "/stamp-reconciliations" : "/stamp-reconciliations?status=VARIANCE"}
            className="btn btn-ghost"
          >
            {status === "VARIANCE" ? t(locale, "common.filter") : t(locale, "ops.varianceQueue")}
          </Link>
        }
      />
      <PageListShell>
        {hasAdminSystem(user) ? (
          <MutationForm action={runStampCloseAction} locale={locale} className="mb-4">
            <SubmitButton locale={locale}>{t(locale, "ops.runClose")}</SubmitButton>
          </MutationForm>
        ) : null}
        <p className="ui-section-desc">{t(locale, "ops.closedHint")}</p>
        <DataGrid
          locale={locale}
          features={{ filters: true, edit: false }}
          rowIds={rows.data.map((item) => item.id)}
          columns={[
            t(locale, "ops.period"),
            t(locale, "common.organization"),
            t(locale, "ops.declaredIssued"),
            t(locale, "ops.used"),
            t(locale, "ops.returned"),
            t(locale, "ops.destroyed"),
            t(locale, "ops.outstanding"),
            t(locale, "ops.variance"),
            t(locale, "common.status"),
            t(locale, "common.actions"),
          ]}
          empty={t(locale, "ops.emptyReconciliations")}
          rows={rows.data.map((item) => {
            const closed = (item.status ?? "").toUpperCase() === "CLOSED";
            return [
              item.periodKey ?? "—",
              item.organizationId ? (
                <Link key={`${item.id}-o`} href={`/organizations/${item.organizationId}`} className="ui-link font-mono">
                  {item.organizationId.slice(0, 8)}
                </Link>
              ) : (
                "—"
              ),
              String(item.declaredIssued ?? "—"),
              String(item.used ?? "—"),
              String(item.returned ?? "—"),
              String(item.destroyed ?? "—"),
              String(item.outstanding ?? "—"),
              String(item.variance ?? "—"),
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
              closed ? (
                "—"
              ) : (
                <div key={`${item.id}-a`} className="flex flex-col gap-2">
                  <MutationForm action={acknowledgeReconciliationAction.bind(null, item.id)} locale={locale}>
                    <SubmitButton locale={locale} variant="ghost">
                      {t(locale, "ops.acknowledge")}
                    </SubmitButton>
                  </MutationForm>
                  <MutationForm action={resolveReconciliationAction.bind(null, item.id)} locale={locale} className="grid gap-2">
                    <Field label={t(locale, "common.reason")}>
                      <input className="field" name="notes" required />
                    </Field>
                    <SubmitButton locale={locale}>{t(locale, "ops.resolve")}</SubmitButton>
                  </MutationForm>
                </div>
              ),
            ];
          })}
        />
      </PageListShell>
    </>
  );
}
