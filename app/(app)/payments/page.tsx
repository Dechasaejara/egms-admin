import Link from "next/link";
import { runUsageInvoicesAction } from "@/lib/actions/operations";
import { listAdminPayments } from "@/lib/api/payments";
import { listOrganizations } from "@/lib/api/organizations";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canApproveStamps, hasAdminSystem } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string; status?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canApproveStamps(user)) return <ForbiddenState locale={locale} />;

  const { organizationId, status } = await searchParams;
  const [payments, organizations] = await Promise.all([
    query((token) => listAdminPayments(token, { organizationId, status })),
    query((token) => listOrganizations(token)),
  ]);
  if (!payments.ok) return <PageFailure locale={locale} error={payments.error} />;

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
              value={organizationId}
              includeAll
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        {hasAdminSystem(user) ? (
          <MutationForm action={runUsageInvoicesAction} locale={locale} className="mb-4">
            <SubmitButton locale={locale}>{t(locale, "ops.runInvoices")}</SubmitButton>
          </MutationForm>
        ) : null}
        <DataGrid
          locale={locale}
          features={{ filters: true, edit: false }}
          rowIds={payments.data.map((item) => item.id)}
          viewHref="/payments/{id}"
          columns={[
            t(locale, "ops.period"),
            t(locale, "common.organization"),
            t(locale, "ops.stampCount"),
            t(locale, "ops.amount"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "ops.emptyPayments")}
          rows={payments.data.map((item) => [
            item.metadata?.periodKey ?? "—",
            item.organizationId ? (
              <Link key={`${item.id}-org`} href={`/organizations/${item.organizationId}`} className="ui-link font-mono">
                {item.organizationId.slice(0, 8)}
              </Link>
            ) : (
              "—"
            ),
            String(item.metadata?.stampCount ?? "—"),
            `${item.amount ?? "—"} ${item.currency ?? ""}`.trim(),
            <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
          ])}
        />
      </PageListShell>
    </>
  );
}
