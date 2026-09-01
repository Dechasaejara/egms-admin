import { getUidPolicy, listUidPolicies } from "@/lib/api/uid";
import { UidPolicyWizard } from "@/components/uid/UidPolicyWizard";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canApproveUid, canCreateUid, canReadUid } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryRecord } from "@/lib/query";
import { pickUidPolicy, platformUidPolicies } from "@/lib/uid-policy";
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

  const live = allPolicies.ok
    ? pickUidPolicy(
        platformUidPolicies(allPolicies.data).filter(
          (item) => normalizeStatus(item.status) === "ACTIVE",
        ),
      )
    : undefined;

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={policy.data.nameEn}
        titleAm={policy.data.nameAm}
        status={policy.data.status}
        meta={
          <span className="font-mono">
            {policy.data.code}
            {policy.data.template ? ` · ${policy.data.template}` : ""}
          </span>
        }
      />

      <UidPolicyWizard
        locale={locale}
        policy={policy.data}
        canCreate={canCreateUid(user)}
        canApprove={canApproveUid(user)}
        livePolicyId={live?.id}
      />
    </>
  );
}
