import "server-only";

import Link from "next/link";
import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import type { AuthUser, Organization, StampReconciliation } from "@/lib/api/types";
import {
  canApproveStampReconciliation,
  canReadStampReconciliation,
  hasAdminSystem,
} from "@/lib/auth/permissions";
import {
  listOrganizationStampReconciliationsForFeature,
  listStampReconciliationsForFeature,
} from "@/features/stamp-reconciliations/api";
import { parseStampReconciliationsListUrlQuery } from "@/features/stamp-reconciliations/list-query";
import { STAMP_RECONCILIATION_CLOSED_STATUS } from "@/features/stamp-reconciliations/schemas";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import {
  acknowledgeReconciliationAction,
  resolveReconciliationAction,
  runStampCloseAction,
} from "@/lib/actions/operations";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import {
  organizationScopeParam,
  resolveOrganizationScope,
} from "@/lib/organization-scope.server";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";

type StampReconciliationsListModel = {
  rows: StampReconciliation[];
  organizations: QueryResult<Organization[]>;
  organizationId?: string;
  organizationParam: string;
  national: boolean;
  status?: string;
  page: number;
  pageSize: number;
  totalItems: number;
};

async function loadStampReconciliationsListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<StampReconciliationsListModel>> {
  if (!canReadStampReconciliation(actor)) return { kind: "forbidden" };

  const urlQuery = parseStampReconciliationsListUrlQuery(params);
  const organizationId = await resolveOrganizationScope(urlQuery.organizationId);
  const organizationParam = await organizationScopeParam(urlQuery.organizationId);
  const national = canApproveStampReconciliation(actor);

  const [rowsResult, organizations] = await Promise.all([
    national
      ? query((token) =>
          listStampReconciliationsForFeature(token, {
            status: urlQuery.status,
            page: urlQuery.page,
            pageSize: urlQuery.pageSize,
          }),
        )
      : organizationId
        ? query((token) =>
            listOrganizationStampReconciliationsForFeature(token, organizationId, {
              status: urlQuery.status,
              page: urlQuery.page,
              pageSize: urlQuery.pageSize,
            }),
          )
        : Promise.resolve(null),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);

  if (rowsResult && !rowsResult.ok) {
    return { kind: "error", error: rowsResult.error };
  }

  const page = rowsResult?.ok
    ? rowsResult.data
    : {
        data: [] as StampReconciliation[],
        pageInfo: {
          currentPage: urlQuery.page,
          pageSize: urlQuery.pageSize,
          totalPages: 1,
          totalItems: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
  const serverPagination = toServerPagination(
    page.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: page.data,
      organizations,
      organizationId,
      organizationParam,
      national,
      status: urlQuery.status,
      page: serverPagination.page,
      pageSize: serverPagination.pageSize,
      totalItems: serverPagination.totalItems,
    },
  };
}

export async function StampReconciliationsListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadStampReconciliationsListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const {
    rows,
    organizations,
    organizationId,
    organizationParam,
    national,
    status,
  } = model.data;
  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );
  const varianceHref =
    status === "VARIANCE"
      ? organizationParam && organizationParam !== "all"
        ? `/stamp-reconciliations?organizationId=${organizationParam}`
        : "/stamp-reconciliations"
      : `/stamp-reconciliations?status=VARIANCE${
          organizationParam && organizationParam !== "all"
            ? `&organizationId=${organizationParam}`
            : ""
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
              {status === "VARIANCE"
                ? t(locale, "common.filter")
                : t(locale, "ops.varianceQueue")}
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
            hasAdminSystem(actor)
              ? {
                  label: t(locale, "ops.runClose"),
                  title: t(locale, "ops.runClose"),
                  description: t(locale, "ops.reconciliationsBody"),
                  form: (
                    <MutationForm
                      action={runStampCloseAction}
                      locale={locale}
                      className="grid gap-4"
                    >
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
                      const closed =
                        (item.status ?? "").toUpperCase() ===
                        STAMP_RECONCILIATION_CLOSED_STATUS;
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
