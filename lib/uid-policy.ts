import type { StampBatch, StampOrder, UidPolicy } from "@/lib/api/types";
import { batchesFromStampOrder } from "@/lib/uid-batch";
import { sanitizeUidComponentsForCreate } from "@/lib/validation/uid-components";
import { buildUidTemplateFromComponents } from "@/lib/validation/uid-policy";
import { normalizeStatus, remainingIssueQty } from "@/features/workflows/workflow";
import { t, type Locale } from "@/lib/i18n";
export function platformUidPolicies(policies: UidPolicy[]) {
  return policies.filter((policy) => !policy.organizationId);
}

export function filterUidPoliciesByOrganization(
  policies: UidPolicy[],
  organizationId?: string,
) {
  if (!organizationId) return policies;
  return policies.filter((policy) => policy.organizationId === organizationId);
}

export function uidPoliciesForScope(
  policies: UidPolicy[],
  organizationId?: string,
) {
  if (!organizationId) return platformUidPolicies(policies);
  return policies.filter((policy) => policy.organizationId === organizationId);
}

export function sortUidPolicies(policies: UidPolicy[]) {
  return [...policies].sort((left, right) => {
    const byPriority = (right.priority ?? 0) - (left.priority ?? 0);
    if (byPriority !== 0) return byPriority;
    return left.code.localeCompare(right.code);
  });
}

export function pickUidPolicy(policies: UidPolicy[]) {
  return [...policies].sort((left, right) => {
    const leftWide = !left.productId && !left.markingTypeId ? 0 : 1;
    const rightWide = !right.productId && !right.markingTypeId ? 0 : 1;
    if (leftWide !== rightWide) return leftWide - rightWide;
    return (right.priority ?? 0) - (left.priority ?? 0);
  })[0];
}

export function defaultUidPolicyValues(source?: UidPolicy) {
  const components = source?.components?.length
    ? sanitizeUidComponentsForCreate(source.components)
    : undefined;
  return {
    code: source?.code ?? "DEFAULT",
    nameEn: source?.nameEn ?? "Default UID policy",
    nameAm: source?.nameAm ?? "ነባሪ የዩአይዲ ደንብ",
    template: components?.length
      ? buildUidTemplateFromComponents(components)
      : source?.template ?? "{ORG}{PRODUCT}{SEQ}",
    priority: source?.priority ?? 100,
    validationRegex: source?.validationRegex ?? "",
    minLength: source?.minLength,
    maxLength: source?.maxLength,
    organizationId: source?.organizationId ?? "",
    productId: source?.productId ?? "",
    markingTypeId: source?.markingTypeId ?? "",
    components,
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

export const UID_PHASES = ["configure", "review", "activate", "operate"] as const;

export const UID_PHASE_LABEL: Record<(typeof UID_PHASES)[number], string> = {
  configure: "uid.phaseConfigure",
  review: "uid.phaseReview",
  activate: "uid.phaseActivate",
  operate: "uid.phaseOperate",
};

export const UID_PHASE_BODY: Record<(typeof UID_PHASES)[number], string> = {
  configure: "uid.phaseConfigureBody",
  review: "uid.phaseReviewBody",
  activate: "uid.phaseActivateBody",
  operate: "uid.phaseOperateBody",
};

export function uidPhaseIndex(policy?: UidPolicy | null) {
  if (!policy) return 0;
  const status = normalizeStatus(policy.status);
  if (status === "DRAFT" || status === "") return 0;
  if (status === "PENDING_APPROVAL") return policy.approvedAt ? 2 : 1;
  if (status === "ACTIVE" || status === "RETIRED") return 3;
  return 0;
}

export function uidCurrentPhase(
  policy?: UidPolicy | null,
): (typeof UID_PHASES)[number] {
  return UID_PHASES[uidPhaseIndex(policy)] ?? "configure";
}

export function pickWorkingUidPolicy(groups: {
  draft: UidPolicy[];
  pending: UidPolicy[];
  active: UidPolicy[];
}) {
  return (
    pickUidPolicy(groups.draft) ??
    pickUidPolicy(groups.pending) ??
    pickUidPolicy(groups.active)
  );
}

export function uidWorkflowIndex(policy?: UidPolicy | null) {
  if (!policy) return 0;
  const status = normalizeStatus(policy.status);
  if (status === "DRAFT" || status === "") return 1;
  if (status === "PENDING_APPROVAL") return policy.approvedAt ? 5 : 4;
  if (status === "ACTIVE" || status === "RETIRED") return 6;
  return 1;
}

export function uidCurrentStep(
  policy?: UidPolicy | null,
): (typeof UID_WORKFLOW_STEPS)[number] {
  if (!policy) return "create";
  const status = normalizeStatus(policy.status);
  if (status === "DRAFT" || status === "") return "validate";
  if (status === "PENDING_APPROVAL") return policy.approvedAt ? "activate" : "approve";
  if (status === "ACTIVE") return "generate";
  return "validate";
}

export const UID_STEP_BODY: Record<(typeof UID_WORKFLOW_STEPS)[number], string> = {
  create: "uid.stepCreateBody",
  validate: "uid.stepValidateBody",
  preview: "uid.stepPreviewBody",
  submit: "uid.stepSubmitBody",
  approve: "uid.stepApproveBody",
  activate: "uid.stepActivateBody",
  generate: "uid.stepGenerateBody",
};

export function matchingUidPolicies(
  batch: {
    organizationId?: string;
    productId?: string;
    markingTypeId?: string;
  },
  policies: UidPolicy[],
) {
  return sortUidPolicies(
    policies.filter((policy) => {
      if (normalizeStatus(policy.status) !== "ACTIVE") return false;
      if (policy.organizationId && policy.organizationId !== batch.organizationId) {
        return false;
      }
      if (policy.productId && policy.productId !== batch.productId) {
        return false;
      }
      if (policy.markingTypeId && policy.markingTypeId !== batch.markingTypeId) {
        return false;
      }
      return true;
    }),
  );
}

export function uidPolicyScopeLabel(locale: Locale, policy: UidPolicy) {
  const parts: string[] = [];
  if (policy.organizationId) {
    parts.push(t(locale, "uid.scopeOrgShort"));
  } else {
    parts.push(t(locale, "uid.scopePlatformShort"));
  }
  if (policy.productId) parts.push(t(locale, "common.product"));
  if (policy.markingTypeId) parts.push(t(locale, "common.markingType"));
  return parts.join(" · ");
}

export function uidPolicyOptionLabel(locale: Locale, policy: UidPolicy) {
  const name = policy.nameEn || policy.code;
  const scope = uidPolicyScopeLabel(locale, policy);
  const priority = policy.priority ?? 0;
  return `${policy.code} — ${name} (${scope}, ${t(locale, "uid.priorityShort", { priority })})`;
}

export function collectIssuableBatches(orders: StampOrder[]) {
  const seen = new Set<string>();
  const batches: StampBatch[] = [];
  for (const order of orders) {
    for (const batch of batchesFromStampOrder(order)) {
      if (seen.has(batch.id) || remainingIssueQty(batch) <= 0) continue;
      seen.add(batch.id);
      batches.push(batch);
    }
  }
  return batches;
}

export function collectStampBatches(orders: StampOrder[]) {
  const seen = new Set<string>();
  const batches: StampBatch[] = [];
  for (const order of orders) {
    for (const batch of batchesFromStampOrder(order)) {
      if (seen.has(batch.id)) continue;
      seen.add(batch.id);
      batches.push(batch);
    }
  }
  return batches;
}
