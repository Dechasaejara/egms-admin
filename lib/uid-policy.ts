import type { Organization, StampBatch, StampOrder, UidPolicy } from "@/lib/api/types";
import { normalizeStatus, remainingIssueQty } from "@/lib/workflow";

export function matchUidPolicies(
  policies: UidPolicy[],
  organizationId?: string | null,
) {
  if (organizationId) {
    return policies.filter((policy) => policy.organizationId === organizationId);
  }
  return policies.filter((policy) => !policy.organizationId);
}

export function pickUidPolicy(
  policies: UidPolicy[],
  organizationId?: string | null,
) {
  return [...matchUidPolicies(policies, organizationId)].sort((left, right) => {
    const leftWide = !left.productId && !left.markingTypeId ? 0 : 1;
    const rightWide = !right.productId && !right.markingTypeId ? 0 : 1;
    if (leftWide !== rightWide) return leftWide - rightWide;
    return (right.priority ?? 0) - (left.priority ?? 0);
  })[0];
}

export function defaultUidPolicyValues(
  organization?: Organization | null,
  source?: UidPolicy,
) {
  return {
    code: source?.code ?? (organization ? `ORG-${organization.tin}` : "DEFAULT"),
    nameEn:
      source?.nameEn ??
      (organization ? `${organization.legalNameEn} UID` : "Default UID policy"),
    nameAm:
      source?.nameAm ??
      (organization?.legalNameAm
        ? `${organization.legalNameAm} ዩአይዲ`
        : "ነባሪ የዩአይዲ ደንብ"),
    template: source?.template ?? "{ORG}{PRODUCT}{SEQ}",
    priority: source?.priority ?? 100,
    validationRegex: source?.validationRegex ?? "",
    minLength: source?.minLength,
    maxLength: source?.maxLength,
    organizationId: organization?.id ?? source?.organizationId ?? "",
    productId: source?.productId ?? "",
    markingTypeId: source?.markingTypeId ?? "",
    components: source?.components,
  };
}

export const UID_WORKFLOW_STEPS = [
  "create",
  "validate",
  "preview",
  "submit",
  "approve",
  "activate",
  "generate",
] as const;

export function pickWorkingUidPolicy(
  groups: {
    draft: UidPolicy[];
    pending: UidPolicy[];
    active: UidPolicy[];
  },
  organizationId?: string | null,
) {
  return (
    pickUidPolicy(groups.draft, organizationId) ??
    pickUidPolicy(groups.pending, organizationId) ??
    pickUidPolicy(groups.active, organizationId)
  );
}

export function uidWorkflowIndex(policy?: UidPolicy | null) {
  if (!policy) return 0;
  const status = normalizeStatus(policy.status);
  if (status === "DRAFT" || status === "") return 1;
  if (status === "VALIDATED") return 3;
  if (status === "PENDING_APPROVAL") return policy.approvedAt ? 5 : 4;
  if (status === "APPROVED") return 5;
  if (status === "ACTIVE" || status === "RETIRED") return 6;
  return 1;
}

export function collectIssuableBatches(orders: StampOrder[]) {
  const seen = new Set<string>();
  const batches: StampBatch[] = [];
  for (const order of orders) {
    const found = [
      ...(order.batches ?? []),
      ...(order.items ?? []).flatMap((item) => item.batches ?? []),
    ];
    for (const batch of found) {
      if (seen.has(batch.id) || remainingIssueQty(batch) <= 0) continue;
      seen.add(batch.id);
      batches.push(batch);
    }
  }
  return batches;
}
