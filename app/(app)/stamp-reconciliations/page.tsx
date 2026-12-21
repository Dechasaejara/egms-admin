import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import Link from "next/link";
import {
  acknowledgeReconciliationAction,
  resolveReconciliationAction,
  runStampCloseAction,
} from "@/lib/actions/operations";
import {
  listOrganizationStampReconciliations,
  listStampReconciliations,
} from "@/lib/api/stamp-reconciliations";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { ButtonLink } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  canApproveStampReconciliation,
  canReadStampReconciliation,
  hasAdminSystem,
} from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { organizationScopeParam, resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function StampReconciliationsPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string; status?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadStampReconciliation(user)) return <ForbiddenState locale={locale} />;

    const organizationId = await resolveOrganizationScope(params.organizationId);
  const organizationParam = await organizationScopeParam(params.organizationId);
  const national = canApproveStampReconciliation(user);
  const { status } = params;
  const [rowsResult, organizations] = await Promise.all([
    national
      ? query((token) => listStampReconciliations(token, { status: status || undefined }))
      : organizationId
        ? query((token) => listOrganizationStampReconciliations(token, organizationId))
        : Promise.resolve(null),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
  if (rowsResult && !rowsResult.ok) return <PageFailure locale={locale} error={rowsResult.error} />;

  const rows = (rowsResult?.ok ? rowsResult.data : []).filter((item) =>
    !national && status ? (item.status ?? "").toUpperCase() === status.toUpperCase() : true,
  );
  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );
  const varianceHref = status === "VARIANCE"
    ? organizationParam && organizationParam !== "all"
      ? `/stamp-reconciliations?organizationId=${organizationParam}`
      : "/stamp-reconciliations"
    : `/stamp-reconciliations?status=VARIANCE${
        organizationParam && organizationParam !== "all" ? `&organizationId=${organizationParam}` : ""
      }`;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.reconciliationsTitle")}
        description={t(locale, "ops.reconciliationsBody")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {organizations.ok ? (
              <OrganizationScopeFilter
                locale={locale}
                organizations={organizations.data}
                value={organizationParam}
                includeAll={national}
              />
            ) : (
              <SectionFailure locale={locale} error={organizations.error} />
            )}
            <Link href={varianceHref} className="btn btn-ghost">
              {status === "VARIANCE" ? t(locale, "common.filter") : t(locale, "ops.varianceQueue")}
            </Link>
          </div>
        }
      />
      <PageListShell>
        {!national && !organizationId ? (
          <p className="ui-section-desc">{t(locale, "ops.selectOrg")}</p>
        ) : null}
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          viewHref="/stamp-reconciliations/{id}"
          exportFilename="egms-stamp-variance"
          create={
            hasAdminSystem(user)
              ? {
                  label: t(locale, "ops.runClose"),
                  title: t(locale, "ops.runClose"),
                  description: t(locale, "ops.reconciliationsBody"),
                  form: (
                    <MutationForm action={runStampCloseAction} locale={locale} className="grid gap-4">
                      <SubmitButton locale={locale} className="w-full sm:ml-auto sm:w-auto">
                        {t(locale, "ops.runClose")}
                      </SubmitButton>
                    </MutationForm>
                  ),
                }
              : undefined
          }
          edit={
            national
              ? {
                  title: t(locale, "ops.review"),
                  description: t(locale, "ops.closedHint"),
                  forms: Object.fromEntries(
                    rows.map((item) => {
                      const closed = (item.status ?? "").toUpperCase() === "CLOSED";
                      if (closed) {
                        return [item.id, <p key={item.id}>{t(locale, "ops.closedHint")}</p>];
                      }
                      return [
                        item.id,
                        <div key={item.id} className="grid gap-4">
                          <MutationForm
                            action={acknowledgeReconciliationAction.bind(null, item.id)}
                            locale={locale}
                            className="grid gap-3"
                          >
                            <Field label={t(locale, "common.notes")}>
                              <textarea className="field" name="notes" rows={2} />
                            </Field>
                            <SubmitButton locale={locale} variant="secondary">
                              {t(locale, "ops.acknowledge")}
                            </SubmitButton>
                          </MutationForm>
                          <MutationForm
                            action={resolveReconciliationAction.bind(null, item.id)}
                            locale={locale}
                            className="grid gap-3"
                          >
                            <Field label={t(locale, "common.reason")}>
                              <textarea className="field" name="notes" rows={3} required />
                            </Field>
                            <SubmitButton locale={locale}>{t(locale, "ops.resolve")}</SubmitButton>
                          </MutationForm>
                        </div>,
                      ];
                    }),
                  ),
                }
              : undefined
          }
          rowIds={rows.map((item) => item.id)}
          searchValues={rows.map((item) => {
            const org = item.organizationId ? orgById.get(item.organizationId) : undefined;
            return [item.periodKey, item.status, org?.legalNameEn, org?.legalNameAm]
              .filter(Boolean)
              .join(" ");
          })}
          mobilePrimaryColumnId="column-1"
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
          ]}
          empty={t(locale, "ops.emptyReconciliations")}
          rows={rows.map((item) => {
            const org = item.organizationId ? orgById.get(item.organizationId) : undefined;
            return [
              item.periodKey ?? "—",
              org ? (
                <Link key={`${item.id}-o`} href={`/organizations/${org.id}`} className="ui-link">
                  <BilingualName en={org.legalNameEn} am={org.legalNameAm} locale={locale} />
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
            ];
          })}
        />
      </PageListShell>
    </>
  );
}
