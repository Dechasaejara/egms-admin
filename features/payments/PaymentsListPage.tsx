import "server-only";

import Link from "next/link";
import type { AuthUser, Organization, PaymentIntent } from "@/lib/api/types";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import {
  canManagePayments,
  canReadPayments,
  hasAdminSystem,
} from "@/lib/auth/permissions";
import { listPaymentsForFeature } from "@/features/payments/api";
import {
  MarkPaymentPaidForm,
  RunUsageInvoicesForm,
} from "@/features/payments/components/PaymentForms";
import {
  parsePaymentsListUrlQuery,
  paymentStatusFacetOptions,
} from "@/features/payments/list-query";
import { isPayablePaymentStatus } from "@/features/payments/schemas";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { toServerPagination } from "@/lib/list-pagination";
import {
  organizationScopeParam,
  resolveOrganizationScope,
} from "@/lib/organization-scope.server";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";

type PaymentsListModel = {
  organizationId?: string;
  organizationParam: string;
  national: boolean;
  payments: PaymentIntent[];
  organizations: QueryResult<Organization[]>;
  canRunInvoices: boolean;
  serverPagination?: ReturnType<typeof toServerPagination>;
  pageSize: number;
  status?: string;
};

async function loadPaymentsListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<PaymentsListModel>> {
  if (!canReadPayments(actor)) return { kind: "forbidden" };

  const urlQuery = parsePaymentsListUrlQuery(params);
  const organizationId = await resolveOrganizationScope(urlQuery.organizationId);
  const organizationParam = await organizationScopeParam(urlQuery.organizationId);
  const national = canManagePayments(actor);
  const [payments, organizations] = await Promise.all([
    national || organizationId
      ? query((token) =>
          listPaymentsForFeature(
            token,
            {
              organizationId: organizationId ?? undefined,
              status: urlQuery.status,
              page: urlQuery.page,
              pageSize: urlQuery.pageSize,
            },
            { national },
          ),
        )
      : Promise.resolve(null),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
  if (payments && !payments.ok) return { kind: "error", error: payments.error };

  return {
    kind: "ok",
    data: {
      organizationId: organizationId ?? undefined,
      organizationParam,
      national,
      payments: payments?.ok ? payments.data.data : [],
      organizations,
      canRunInvoices: hasAdminSystem(actor),
      serverPagination: payments?.ok
        ? toServerPagination(
            payments.data.pageInfo,
            urlQuery.pageSize,
            urlQuery.page,
          )
        : undefined,
      pageSize: urlQuery.pageSize,
      status: urlQuery.status,
    },
  };
}

export async function PaymentsListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadPaymentsListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const {
    organizationId,
    organizationParam,
    national,
    payments,
    organizations,
    canRunInvoices,
    serverPagination,
    pageSize,
    status,
  } = model.data;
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
              alsoClear={["page", "status"]}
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
          features={SERVER_LIST_GRID_FEATURES}
          serverPagination={serverPagination}
          initialPageSize={pageSize}
          exportFilename="egms-usage-invoices"
          toolbar={
            <ServerListToolbar
              locale={locale}
              facets={[
                {
                  value: status ?? "",
                  options: paymentStatusFacetOptions(locale),
                  placeholder: t(locale, "grid.allValues"),
                  ariaLabel: t(locale, "common.status"),
                },
              ]}
            />
          }
          create={
            canRunInvoices
              ? {
                  label: t(locale, "ops.runInvoices"),
                  title: t(locale, "ops.runInvoices"),
                  description: t(locale, "ops.paymentsBody"),
                  form: <RunUsageInvoicesForm locale={locale} />,
                }
              : undefined
          }
          edit={
            national
              ? {
                  title: t(locale, "ops.markPaid"),
                  description: t(locale, "ops.paymentsBody"),
                  forms: Object.fromEntries(
                    payments.map((item) => [
                      item.id,
                      isPayablePaymentStatus(item.status) ? (
                        <MarkPaymentPaidForm
                          key={item.id}
                          locale={locale}
                          paymentId={item.id}
                        />
                      ) : (
                        <p key={item.id}>{t(locale, "ops.paymentsBody")}</p>
                      ),
                    ]),
                  ),
                }
              : undefined
          }
          rowIds={payments.map((item) => item.id)}
          viewHref="/payments/{id}"
          searchValues={payments.map((item) => {
            const org = item.organizationId
              ? orgById.get(item.organizationId)
              : undefined;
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
          empty={
            status ? t(locale, "grid.noResults") : t(locale, "ops.emptyPayments")
          }
          rows={payments.map((item) => {
            const org = item.organizationId
              ? orgById.get(item.organizationId)
              : undefined;
            return [
              item.metadata?.periodKey ?? "—",
              org ? (
                <Link
                  key={`${item.id}-org`}
                  href={`/organizations/${org.id}`}
                  className="ui-link"
                >
                  <BilingualName
                    en={org.legalNameEn}
                    am={org.legalNameAm}
                    locale={locale}
                  />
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
