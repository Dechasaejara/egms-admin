import type { StampBatch, StampOrder, UidPolicy } from "@/lib/api/types";
import { normalizeStatus, remainingIssueQty } from "@/lib/workflow";

export function platformUidPolicies(policies: UidPolicy[]) {
  return policies.filter((policy) => !policy.organizationId);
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
  return {
    code: source?.code ?? "DEFAULT",
    nameEn: source?.nameEn ?? "Default UID policy",
    nameAm: source?.nameAm ?? "ነባሪ የዩአይዲ ደንብ",
    template: source?.template ?? "{ORG}{PRODUCT}{SEQ}",
    priority: source?.priority ?? 100,
    validationRegex: source?.validationRegex ?? "",
    minLength: source?.minLength,
    maxLength: source?.maxLength,
    organizationId: source?.organizationId ?? "",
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
