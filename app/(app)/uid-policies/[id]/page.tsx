import { getUidPolicy, listUidPolicies } from "@/lib/api/uid";
import { UidPolicyWizard } from "@/components/uid/UidPolicyWizard";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canApproveUid, canCreateUid, canReadUid } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { pickUidPolicy, uidPoliciesForScope } from "@/lib/uid-policy";
import { normalizeStatus } from "@/lib/workflow";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function UidPolicyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadUid(user)) {
    return <ForbiddenState locale={locale} />;
  }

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
