import "server-only";

import type { AuthUser, UidPolicy } from "@/lib/api/types";
import { UidPolicyWizard } from "@/components/uid/UidPolicyWizard";
import { canApproveUid, canCreateUid, canReadUid } from "@/lib/auth/permissions";
import {
  getUidPolicyForFeature,
  listUidPoliciesAllForFeature,
} from "@/features/uid-policies/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { type Locale } from "@/lib/i18n";
import { query, queryRecord, type FeatureResult } from "@/lib/query";
import { pickUidPolicy, uidPoliciesForScope } from "@/lib/uid-policy";
import { normalizeStatus } from "@/lib/workflow";

type UidPolicyDetailModel = {
  policy: UidPolicy;
  livePolicyId?: string;
  canCreate: boolean;
  canApprove: boolean;
};

async function loadUidPolicyDetailModel(
  actor: AuthUser,
  id: string,
): Promise<FeatureResult<UidPolicyDetailModel>> {
  if (!canReadUid(actor)) return { kind: "forbidden" };

  const [policy, allPolicies] = await Promise.all([
    queryRecord((token) => getUidPolicyForFeature(token, id)),
    query((token) => listUidPoliciesAllForFeature(token)),
  ]);
  if (!policy.ok) return { kind: "error", error: policy.error };

  const scoped = allPolicies.ok
    ? uidPoliciesForScope(allPolicies.data, policy.data.organizationId)
    : [];
  const live = pickUidPolicy(
    scoped.filter((item) => normalizeStatus(item.status) === "ACTIVE"),
  );

  return {
    kind: "ok",
    data: {
      policy: policy.data,
      livePolicyId: live?.id,
      canCreate: canCreateUid(actor),
      canApprove: canApproveUid(actor),
    },
  };
}

export async function UidPolicyDetailPage({
  locale,
  actor,
  policyId,
}: {
  locale: Locale;
  actor: AuthUser;
  policyId: string;
}) {
  const model = await loadUidPolicyDetailModel(actor, policyId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { policy, livePolicyId, canCreate, canApprove } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={policy.nameEn}
        titleAm={policy.nameAm}
        status={policy.status}
        meta={
          <span className="font-mono">
            {policy.code}
            {policy.template ? ` · ${policy.template}` : ""}
          </span>
        }
      />
      <UidPolicyWizard
        locale={locale}
        policy={policy}
        canCreate={canCreate}
        canApprove={canApprove}
        livePolicyId={livePolicyId}
      />
    </>
  );
}
