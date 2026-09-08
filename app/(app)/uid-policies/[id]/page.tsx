import { getUidPolicy, listUidPolicies } from "@/lib/api/uid";
import { UidPolicyWizard } from "@/components/uid/UidPolicyWizard";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canApproveUid, canCreateUid, canReadUid } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryRecord } from "@/lib/query";
import { pickUidPolicy, uidPoliciesForScope } from "@/lib/uid-policy";
import { normalizeStatus } from "@/lib/workflow";

export default async function UidPolicyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canReadUid(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const { id } = await params;
  const [policy, allPolicies] = await Promise.all([
    queryRecord((token) => getUidPolicy(token, id)),
    query((token) => listUidPolicies(token)),
  ]);

  if (!policy.ok) {
    return <PageFailure locale={locale} error={policy.error} />;
  }

  const site = policy.data;
  const scoped = allPolicies.ok
    ? uidPoliciesForScope(allPolicies.data, site.organizationId)
    : [];
  const live = pickUidPolicy(
    scoped.filter((item) => normalizeStatus(item.status) === "ACTIVE"),
  );

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={site.nameEn}
        titleAm={site.nameAm}
        status={site.status}
        meta={
          <span className="font-mono">
            {site.code}
            {site.template ? ` · ${site.template}` : ""}
          </span>
        }
      />

      <UidPolicyWizard
        locale={locale}
        policy={site}
        canCreate={canCreateUid(user)}
        canApprove={canApproveUid(user)}
        livePolicyId={live?.id}
      />
    </>
  );
}
