import { statusKey } from "@/lib/format";

export function normalizeStatus(status?: string | null) {
  return statusKey(status);
}

export function orgActions(status?: string | null, kycStatus?: string | null) {
  const value = normalizeStatus(status);
  const kyc = normalizeStatus(kycStatus);
  return {
    submit: value === "APPLICATION" || value === "",
    submitKyc:
      ["APPLICATION", "PENDING_VERIFICATION"].includes(value) &&
      ["", "NOT_STARTED", "REJECTED"].includes(kyc),
    verifyKyc: kyc === "PENDING",
    rejectKyc: kyc === "PENDING",
    approve: value === "PENDING_VERIFICATION" && kyc === "VERIFIED",
    suspend: value === "ACTIVE",
    reactivate: value === "SUSPENDED",
    close: ["ACTIVE", "SUSPENDED"].includes(value),
  };
}

export function facilityActions(status?: string | null) {
  const value = normalizeStatus(status);
  return {
    approve: ["APPLICATION", "DRAFT", "SUBMITTED", "PENDING", "PENDING_APPROVAL"].includes(
      value,
    ),
    suspend: value === "ACTIVE",
    close: ["ACTIVE", "SUSPENDED"].includes(value),
  };
}

export function productionLineActions(status?: string | null) {
  const value = normalizeStatus(status);
  return {
    commission: value === "INACTIVE",
    suspend: value === "ACTIVE",
    reactivate: value === "SUSPENDED",
    decommission: ["INACTIVE", "ACTIVE", "SUSPENDED"].includes(value),
  };
}

export function productionRunActions(status?: string | null) {
  const value = normalizeStatus(status);
  return {
    start: value === "PLANNED",
    pause: value === "RUNNING",
    resume: value === "PAUSED",
    complete: ["RUNNING", "PAUSED"].includes(value),
    cancel: value === "PLANNED",
    updatePlanned: value === "PLANNED",
  };
}

export function edgeGatewayActions(status?: string | null) {
  const value = normalizeStatus(status);
  return {
    suspend: value !== "SUSPENDED",
    activate: value === "SUSPENDED",
  };
}

export function edgeDeviceActions(status?: string | null) {
  const value = normalizeStatus(status);
  return {
    suspend: value !== "SUSPENDED" && value !== "REVOKED",
    revoke: value !== "REVOKED",
  };
}

export function complianceAlertActions(status?: string | null) {
  const value = normalizeStatus(status);
  return {
    acknowledge: value === "OPEN",
    escalate: ["OPEN", "ACKNOWLEDGED", "UNDER_REVIEW"].includes(value),
  };
}

export function complianceCaseActions(status?: string | null) {
  const value = normalizeStatus(status);
  return {
    assign: !["RESOLVED", "CLOSED"].includes(value),
    resolve: ["INVESTIGATION", "INSPECTION_REQUIRED", "ENFORCEMENT"].includes(value),
    close: value === "RESOLVED",
  };
}

export const SUSPICIOUS_REPORT_STATUSES = [
  "RECEIVED",
  "TRIAGED",
  "LINKED_TO_CASE",
  "RESOLVED",
  "DISMISSED",
] as const;

export type SuspiciousReportStatus = (typeof SUSPICIOUS_REPORT_STATUSES)[number];

export function productActions(
  status?: string | null,
  options?: { hasDraftVariants?: boolean; hasPendingVariants?: boolean },
) {
  const value = normalizeStatus(status);
  const isActive = value === "ACTIVE";
  return {
    submit:
      ["DRAFT", ""].includes(value) ||
      Boolean(isActive && options?.hasDraftVariants),
    approve:
      value === "PENDING_APPROVAL" ||
      Boolean(isActive && options?.hasPendingVariants),
    reject:
      value === "PENDING_APPROVAL" ||
      Boolean(isActive && options?.hasPendingVariants),
    suspend: value === "ACTIVE",
    discontinue: ["ACTIVE", "SUSPENDED"].includes(value),
  };
}

export function licenseApplicationActions(status?: string | null) {
  const value = normalizeStatus(status);
  return {
    submit: ["DRAFT", ""].includes(value),
    review: ["SUBMITTED", "PAYMENT_VERIFIED"].includes(value),
    approve: ["SUBMITTED", "UNDER_REVIEW", "PAYMENT_VERIFIED"].includes(value),
    reject: ["SUBMITTED", "UNDER_REVIEW"].includes(value),
    withdraw: ["DRAFT", "SUBMITTED"].includes(value),
  };
}

export function issuedLicenseActions(status?: string | null) {
  const value = normalizeStatus(status);
  return {
    renew: ["ACTIVE", "ISSUED", "EXPIRED"].includes(value),
    suspend: ["ACTIVE", "ISSUED"].includes(value),
    revoke: ["ACTIVE", "ISSUED", "SUSPENDED"].includes(value),
  };
}

export function uidPolicyActions(
  status?: string | null,
  approvedAt?: string | null,
) {
  const value = normalizeStatus(status);
  const approved = Boolean(approvedAt);
  return {
    validate: value === "DRAFT" || value === "",
    preview: value === "DRAFT" || value === "",
    submit: value === "DRAFT",
    approve: value === "PENDING_APPROVAL" && !approved,
    activate: value === "PENDING_APPROVAL" && approved,
    retire: value === "ACTIVE",
  };
}

export const STAMP_ORDER_RAIL = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
] as const;

export const STAMP_LIFECYCLE_RAIL = [
  "ISSUED",
  "ALLOCATED",
  "DELIVERED",
  "AFFIXED",
  "ACTIVATED",
  "IN_MARKET",
] as const;

export function stampOrderActions(status?: string | null) {
  const value = normalizeStatus(status);
  return {
    submit: value === "DRAFT",
    review: ["SUBMITTED", "PAYMENT_VERIFIED"].includes(value),
    approve: ["SUBMITTED", "UNDER_REVIEW", "PAYMENT_VERIFIED"].includes(value),
    reject: ["SUBMITTED", "UNDER_REVIEW"].includes(value),
    cancel: ["DRAFT", "SUBMITTED"].includes(value),
  };
}

export const STAMP_FORWARD: Record<string, string> = {
  ISSUED: "allocate",
  ALLOCATED: "deliver",
  DELIVERED: "affix",
  AFFIXED: "activate",
  ACTIVATED: "in-market",
};

export type StampTransitionKind =
  | "allocate"
  | "deliver"
  | "affix"
  | "activate"
  | "in-market"
  | "cancel"
  | "quarantine"
  | "release-quarantine"
  | "recall"
  | "seize"
  | "destroy"
  | "revoke";

const CONTROL_TRANSITIONS = new Set<StampTransitionKind>([
  "cancel",
  "quarantine",
  "release-quarantine",
  "recall",
  "seize",
  "destroy",
  "revoke",
]);

export function isControlStampTransition(kind: StampTransitionKind) {
  return CONTROL_TRANSITIONS.has(kind);
}

export function legalStampTransitions(status?: string | null): StampTransitionKind[] {
  const value = normalizeStatus(status);
  if (value === "PULLED") return [];
  const next = STAMP_FORWARD[value] as StampTransitionKind | undefined;
  const allowed: StampTransitionKind[] = next ? [next] : [];
  if (value === "ISSUED") allowed.push("cancel");
  if (value === "ACTIVATED" || value === "IN_MARKET") {
    allowed.push("quarantine", "recall", "seize");
  }
  if (value === "QUARANTINED") allowed.push("release-quarantine");
  if (["ISSUED", "ALLOCATED", "DELIVERED", "AFFIXED", "ACTIVATED"].includes(value)) {
    allowed.push("destroy", "revoke");
  }
  if (value === "IN_MARKET" || value === "QUARANTINED") {
    allowed.push("destroy", "revoke");
  }
  return allowed;
}

export function visibleStampTransitions(
  status: string | null | undefined,
  access: { canManage: boolean; canApprove: boolean; canOrder: boolean },
): StampTransitionKind[] {
  return legalStampTransitions(status).filter((kind) => {
    if (kind === "cancel") return access.canManage || access.canApprove || access.canOrder;
    if (
      kind === "quarantine" ||
      kind === "release-quarantine" ||
      kind === "recall" ||
      kind === "seize"
    ) {
      return access.canManage || access.canApprove;
    }
    return access.canManage;
  });
}

export function canRequestReturn(status?: string | null) {
  return ["ISSUED", "ALLOCATED", "DELIVERED"].includes(normalizeStatus(status));
}

import { coerceQty } from "@/lib/format";

export function remainingIssueQty(batch: {
  quantity?: number | string;
  issuedQuantity?: number | string;
}) {
  const total = coerceQty(batch.quantity) ?? 0;
  const issued = coerceQty(batch.issuedQuantity) ?? 0;
  return Math.max(total - issued, 0);
}
