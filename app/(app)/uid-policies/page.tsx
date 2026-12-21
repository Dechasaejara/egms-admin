import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listUidPolicies, listUidPoliciesPage } from "@/lib/api/uid";
import { getMarkingTypes } from "@/lib/api/reference";
import { UidPolicyForm } from "@/components/forms/UidPolicyForm";
import { EditUidPolicyPanel } from "@/components/uid/EditUidPolicyPanel";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canApproveUid, canCreateUid, canReadUid } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import { listAllProducts } from "@/lib/platform-lists";
import { organizationScopeParam, resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import {
  defaultUidPolicyValues,
  pickUidPolicy,
  sortUidPolicies,
  uidPoliciesForScope,
} from "@/lib/uid-policy";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function UidPoliciesPage({
  searchParams,
}: {
  searchParams: Promise<{
    organizationId?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  const organizationId = await resolveOrganizationScope(params.organizationId);
  const organizationParam = await organizationScopeParam(params.organizationId);
  const pagination = parseListPagination(params);
    if (!canReadUid(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const [policiesPage, activePolicies, markingTypes, organizations, products] =
    await Promise.all([
      query((token) =>
        listUidPoliciesPage(token, {
          organizationId: organizationId || undefined,
          page: pagination.page,
          pageSize: pagination.pageSize,
        }),
      ),
      query((token) => listUidPolicies(token, { status: "ACTIVE" })),
      query((token) => getMarkingTypes(token)),
      query((token) => listOrganizationsForScopePicker(token)),
      query((token) => listAllProducts(token)),
    ]);

  if (!policiesPage.ok) {
    return <PageFailure locale={locale} error={policiesPage.error} />;
  }

  const rows = sortUidPolicies(policiesPage.data.data);
  const serverPagination = toServerPagination(
    policiesPage.data.pageInfo,
    pagination.pageSize,
  );
  const live = pickUidPolicy(uidPoliciesForScope(activePolicies.ok ? activePolicies.data : [], organizationId));
  const canCreate = canCreateUid(user);
  const canApprove = canApproveUid(user);
  const values = defaultUidPolicyValues(live);

  return (
    <>
      <PageHeader
        title={t(locale, "uid.title")}
        description={
          organizationId ? t(locale, "uid.scopeOrg") : t(locale, "uid.scopeDefault")
        }
        locale={locale}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: serverPagination.totalItems })}
          </span>
        }
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationParam}
              includeAll
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          caption={t(locale, "uid.allPolicies")}
          exportFilename="egms-uid-policies"
          serverPagination={serverPagination}
          rowIds={rows.map((policy) => policy.id)}
          viewHref="/uid-policies/{id}"
          searchValues={rows.map((policy) =>
            [
              policy.code,
              policy.nameEn,
              policy.nameAm,
              policy.template,
              policy.status,
              policy.priority,
            ]
              .filter((value) => value !== undefined && value !== null && value !== "")
              .join(" "),
          )}
          mobilePrimaryColumnId="column-1"
          columns={[
            t(locale, "common.code"),
            t(locale, "common.name"),
            t(locale, "common.status"),
            t(locale, "common.priority"),
          ]}
          empty={t(locale, "uid.empty")}
          create={
            canCreate
              ? {
                  label: t(locale, "uid.newPolicy"),
                  title: t(locale, "uid.createTitle"),
                  description: t(locale, "uid.createBody"),
                  form: (
                    <UidPolicyForm
                      locale={locale}
                      values={values}
                      markingTypes={markingTypes}
                      organizations={organizations}
                      products={products}
                      modal
                    />
                  ),
                }
              : undefined
          }
          edit={{
            title: t(locale, "uid.editTitle"),
            description: t(locale, "uid.editBody"),
            forms: Object.fromEntries(
              rows.map((policy) => [
                policy.id,
                <EditUidPolicyPanel
                  key={policy.id}
                  locale={locale}
                  policy={policy}
                  canCreate={canCreate}
                  canApprove={canApprove}
                />,
              ]),
            ),
          }}
          rows={rows.map((policy) => [
            <span key={policy.id} className="font-mono font-medium">
              {policy.code}
            </span>,
            <BilingualName
              key={`${policy.id}-n`}
              en={policy.nameEn}
              am={policy.nameAm}
              locale={locale}
            />,
            <StatusBadge key={`${policy.id}-s`} status={policy.status} locale={locale} />,
            policy.priority ?? "—",
          ])}
        />
      </PageListShell>
    </>
  );
}
