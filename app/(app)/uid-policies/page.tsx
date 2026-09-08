import { listOrganizations } from "@/lib/api/organizations";
import { getMarkingTypes } from "@/lib/api/reference";
import { listUidPolicies } from "@/lib/api/uid";
import { UidPolicyForm } from "@/components/forms/UidPolicyForm";
import { EditUidPolicyPanel } from "@/components/uid/EditUidPolicyPanel";
import { UidPolicyOverview } from "@/components/uid/UidPolicyOverview";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canApproveUid, canCreateUid, canReadUid } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { listAllProducts } from "@/lib/platform-lists";
import { query } from "@/lib/query";
import {
  defaultUidPolicyValues,
  filterUidPoliciesByOrganization,
  pickUidPolicy,
  sortUidPolicies,
  uidPoliciesForScope,
} from "@/lib/uid-policy";
import { normalizeStatus } from "@/lib/workflow";

export default async function UidPoliciesPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const { organizationId } = await searchParams;
  const { user } = await requireSession();
  if (!canReadUid(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const [allPolicies, markingTypes, organizations, products] = await Promise.all([
    query((token) => listUidPolicies(token)),
    query((token) => getMarkingTypes(token)),
    query((token) => listOrganizations(token)),
    query((token) => listAllProducts(token)),
  ]);

  if (!allPolicies.ok) {
    return <PageFailure locale={locale} error={allPolicies.error} />;
  }

  const policies = sortUidPolicies(
    filterUidPoliciesByOrganization(allPolicies.data, organizationId),
  );
  const scoped = uidPoliciesForScope(allPolicies.data, organizationId);
  const scopedByStatus = {
    draft: scoped.filter((policy) => normalizeStatus(policy.status) === "DRAFT"),
    pending: scoped.filter(
      (policy) =>
        normalizeStatus(policy.status) === "PENDING_APPROVAL" && !policy.approvedAt,
    ),
    approvedPending: scoped.filter(
      (policy) =>
        normalizeStatus(policy.status) === "PENDING_APPROVAL" && Boolean(policy.approvedAt),
    ),
    active: scoped.filter((policy) => normalizeStatus(policy.status) === "ACTIVE"),
  };
  const live = pickUidPolicy(scopedByStatus.active);
  const draft = pickUidPolicy(scopedByStatus.draft);
  const pending = pickUidPolicy(scopedByStatus.pending);
  const approvedPending = pickUidPolicy(scopedByStatus.approvedPending);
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
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationId ?? ""}
              includeAll
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <div className="detail-list-shell">
        <DataGrid
          locale={locale}
          features={{ filters: true }}
          caption={t(locale, "uid.allPolicies")}
          exportFilename="egms-uid-policies"
          rowIds={policies.map((policy) => policy.id)}
          viewHref="/uid-policies/{id}"
          searchValues={policies.map((policy) =>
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
              policies.map((policy) => [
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
          rows={policies.map((policy) => [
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
      </div>
    </>
  );
}
