import { statusKey } from "@/lib/format";

export function normalizeStatus(status?: string | null) {
  return statusKey(status);
}

export function orgActions(status?: string | null) {
  const value = normalizeStatus(status);
  return {
    submit: ["DRAFT", "REGISTERED", ""].includes(value),
    submitKyc: ["SUBMITTED", "PENDING_KYC", "PENDING"].includes(value),
    verifyKyc: ["PENDING_KYC", "KYC_SUBMITTED", "SUBMITTED"].includes(value),
    rejectKyc: ["PENDING_KYC", "KYC_SUBMITTED", "SUBMITTED"].includes(value),
    approve: ["KYC_VERIFIED", "VERIFIED", "PENDING_APPROVAL", "SUBMITTED"].includes(value),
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
  "TRIAGED",
  "LINKED_TO_CASE",
  "RESOLVED",
  "DISMISSED",
] as const;

export function productActions(status?: string | null) {
  const value = normalizeStatus(status);
  return {
    submit: ["DRAFT", ""].includes(value),
    approve: ["SUBMITTED", "UNDER_REVIEW", "PENDING_APPROVAL"].includes(value),
    reject: ["SUBMITTED", "UNDER_REVIEW"].includes(value),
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
  | "destroy"
  | "revoke";

export function legalStampTransitions(status?: string | null): StampTransitionKind[] {
  const value = normalizeStatus(status);
  const next = STAMP_FORWARD[value] as StampTransitionKind | undefined;
  const allowed: StampTransitionKind[] = next ? [next] : [];
  if (["ISSUED", "ALLOCATED", "DELIVERED", "AFFIXED", "ACTIVATED"].includes(value)) {
    allowed.push("destroy", "revoke");
  }
  if (value === "IN_MARKET") allowed.push("revoke");
  return allowed;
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
