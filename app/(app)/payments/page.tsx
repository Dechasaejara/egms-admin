import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import Link from "next/link";
import { markPaymentPaidAction, runUsageInvoicesAction } from "@/lib/actions/operations";
import { listAdminPayments, listOrganizationPayments } from "@/lib/api/payments";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  canManagePayments,
  canReadPayments,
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

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string; status?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadPayments(user)) return <ForbiddenState locale={locale} />;

    const organizationId = await resolveOrganizationScope(params.organizationId);
  const organizationParam = await organizationScopeParam(params.organizationId);
  const national = canManagePayments(user);
  const { status } = params;
  const [payments, organizations] = await Promise.all([
    national
      ? query((token) => listAdminPayments(token, { organizationId, status }))
      : organizationId
        ? query((token) => listOrganizationPayments(token, organizationId))
        : Promise.resolve(null),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
  if (payments && !payments.ok) return <PageFailure locale={locale} error={payments.error} />;

  const rows = (payments?.ok ? payments.data : []).filter((item) =>
    !national && status ? (item.status ?? "").toUpperCase() === status.toUpperCase() : true,
  );
  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.paymentsTitle")}
        description={t(locale, "ops.paymentsBody")}
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationParam}
              includeAll={national}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        {!national && !organizationId ? (
          <p className="ui-section-desc">{t(locale, "ops.selectOrg")}</p>
        ) : null}
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          exportFilename="egms-usage-invoices"
          create={
            hasAdminSystem(user)
              ? {
                  label: t(locale, "ops.runInvoices"),
                  title: t(locale, "ops.runInvoices"),
                  description: t(locale, "ops.paymentsBody"),
                  form: (
                    <MutationForm action={runUsageInvoicesAction} locale={locale} className="grid gap-4">
                      <SubmitButton locale={locale} className="w-full sm:ml-auto sm:w-auto">
                        {t(locale, "ops.runInvoices")}
                      </SubmitButton>
                    </MutationForm>
                  ),
                }
              : undefined
          }
          edit={
            national
              ? {
                  title: t(locale, "ops.markPaid"),
                  description: t(locale, "ops.paymentsBody"),
                  forms: Object.fromEntries(
                    rows.map((item) => {
                      const payable = ["PENDING", "PROCESSING", "FAILED"].includes(
                        (item.status ?? "").toUpperCase(),
                      );
                      return [
                        item.id,
                        payable ? (
                          <MutationForm
                            key={item.id}
                            action={markPaymentPaidAction.bind(null, item.id)}
                            locale={locale}
                            className="grid gap-4"
                          >
                            <Field label={t(locale, "ops.providerReference")}>
                              <input className="field" name="providerReference" required autoComplete="off" />
                            </Field>
                            <Field label={t(locale, "ops.notes")}>
                              <input className="field" name="notes" autoComplete="off" />
                            </Field>
                            <SubmitButton locale={locale}>{t(locale, "ops.markPaid")}</SubmitButton>
                          </MutationForm>
                        ) : (
                          <p key={item.id}>{t(locale, "ops.paymentsBody")}</p>
                        ),
                      ];
                    }),
                  ),
                }
              : undefined
          }
          rowIds={rows.map((item) => item.id)}
          viewHref="/payments/{id}"
          searchValues={rows.map((item) => {
            const org = item.organizationId ? orgById.get(item.organizationId) : undefined;
            return [
              item.metadata?.periodKey,
              item.status,
              item.amount,
              item.currency,
              org?.legalNameEn,
              org?.legalNameAm,
            ]
              .filter(Boolean)
              .join(" ");
          })}
          mobilePrimaryColumnId="column-1"
          columns={[
            t(locale, "ops.period"),
            t(locale, "common.organization"),
            t(locale, "ops.stampCount"),
            t(locale, "ops.amount"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "ops.emptyPayments")}
          rows={rows.map((item) => {
            const org = item.organizationId ? orgById.get(item.organizationId) : undefined;
            return [
              item.metadata?.periodKey ?? "—",
              org ? (
                <Link key={`${item.id}-org`} href={`/organizations/${org.id}`} className="ui-link">
                  <BilingualName en={org.legalNameEn} am={org.legalNameAm} locale={locale} />
                </Link>
              ) : (
                "—"
              ),
              String(item.metadata?.stampCount ?? "—"),
              `${item.amount ?? "—"} ${item.currency ?? ""}`.trim(),
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
            ];
          })}
        />
      </PageListShell>
    </>
  );
}
