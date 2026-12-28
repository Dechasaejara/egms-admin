import "server-only";

import Link from "next/link";

import type { AuthUser, UidPolicy } from "@/lib/api/types";
import { UidPolicyWizard } from "@/features/uid-policies/components/UidPolicyWizard";
import { canApproveUid, canCreateUid, canReadUid } from "@/lib/auth/permissions";
import {
  getUidPolicyForFeature,
  listUidPoliciesAllForFeature,
} from "@/features/uid-policies/api";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import { BilingualName } from "@/components/ui/Bilingual";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord, type FeatureResult } from "@/lib/query";
import { pickUidPolicy, uidPoliciesForScope } from "@/lib/uid-policy";
import { normalizeStatus } from "@/features/workflows/workflow";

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
  const title =
    locale === "am" ? policy.nameAm || policy.nameEn : policy.nameEn || policy.nameAm;
  const componentCount = policy.components?.length ?? 0;
  const active = normalizeStatus(policy.status) === "ACTIVE";

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/uid-policies"
        parentLabel={t(locale, "uid.title")}
        currentLabel={title}
        entityCode={policy.code}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="shield"
        ariaLabel={t(locale, "common.entitySummary")}
        title={
          <BilingualName en={policy.nameEn} am={policy.nameAm} locale={locale} />
        }
        subtitle={
          policy.template ? (
            <span className="font-mono">{policy.template}</span>
          ) : undefined
        }
        verified={active}
        verifiedLabel={t(locale, "common.verified")}
        status={policy.status}
        meta={[
          {
            id: "code",
            label: t(locale, "common.code"),
            value: policy.code,
            icon: "uid",
            mono: true,
          },
          {
            id: "template",
            label: t(locale, "common.template"),
            value: policy.template,
            icon: "record",
            mono: true,
          },
          {
            id: "priority",
            label: t(locale, "common.priority"),
            value: policy.priority != null ? String(policy.priority) : undefined,
            icon: "audit",
          },
          {
            id: "components",
            label: t(locale, "uid.components"),
            value: String(componentCount),
            icon: "shield",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "components",
            label: t(locale, "uid.components"),
            value: componentCount,
            tone: "primary",
            icon: "shield",
          },
          {
            id: "priority",
            label: t(locale, "common.priority"),
            value: policy.priority != null ? String(policy.priority) : "—",
            tone: "blue",
            icon: "audit",
          },
          {
            id: "approved",
            label: t(locale, "uid.approvedAt"),
            value: formatDate(policy.approvedAt, locale) || "—",
            tone: "gold",
            icon: "calendar",
          },
          {
            id: "created",
            label: t(locale, "common.created"),
            value: formatDate(policy.createdAt, locale) || "—",
            tone: "teal",
            icon: "check",
          },
        ]}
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