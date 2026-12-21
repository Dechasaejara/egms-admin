"use server";

import { canInspectCompliance, canEnforceCompliance } from "@/lib/auth/permissions";
import {
  acknowledgeComplianceAlert,
  assignComplianceCase,
  closeComplianceCase,
  escalateComplianceAlert,
  resolveComplianceCase,
  updateSuspiciousReport,
} from "@/lib/api/compliance";
import { runMutation, type ActionState } from "@/lib/actions/state";
import { SUSPICIOUS_REPORT_STATUSES } from "@/lib/workflow";
import { requireAll, requireTextValue, textField } from "@/lib/validation/form-data";

function reason(formData: FormData) {
  return String(formData.get("reason") ?? "").trim();
}

function compliancePaths(extra: string[] = []) {
  return ["/compliance/alerts", "/compliance/cases", "/compliance/reports", ...extra];
}

export async function acknowledgeComplianceAlertAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(compliancePaths([`/compliance/alerts/${id}`]), (token) =>
    acknowledgeComplianceAlert(token, id),
  { authorize: canInspectCompliance, okKey: "toast.complianceAlertAcknowledged" });
}

export async function escalateComplianceAlertAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(compliancePaths([`/compliance/alerts/${id}`]), (token) =>
    escalateComplianceAlert(token, id),
  { authorize: canInspectCompliance, okKey: "toast.complianceAlertEscalated" });
}

export async function assignComplianceCaseAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const officerUserId = requireTextValue(
    formData,
    "officerUserId",
    "compliance.assignOfficer",
  );
  if (typeof officerUserId !== "string") return officerUserId;

  return runMutation(compliancePaths([`/compliance/cases/${id}`]), (token) =>
    assignComplianceCase(token, id, { officerUserId }),
  { authorize: canInspectCompliance, okKey: "toast.complianceCaseAssigned" });
}

export async function resolveComplianceCaseAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const resolution = requireTextValue(formData, "resolution", "compliance.resolution");
  if (typeof resolution !== "string") return resolution;

  return runMutation(compliancePaths([`/compliance/cases/${id}`]), (token) =>
    resolveComplianceCase(token, id, { resolution }),
  { authorize: canInspectCompliance, okKey: "toast.complianceCaseResolved" });
}

export async function closeComplianceCaseAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(compliancePaths([`/compliance/cases/${id}`]), (token) =>
    closeComplianceCase(token, id, reason(formData) || undefined),
  { authorize: canEnforceCompliance, okKey: "toast.complianceCaseClosed" });
}

export async function updateSuspiciousReportAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "status", errorKey: "verification.updateStatus" },
  ]);
  if (required) return required;
  const status = textField(formData, "status");
  if (!(SUSPICIOUS_REPORT_STATUSES as readonly string[]).includes(status)) {
    return { errorKey: "verification.updateStatus" };
  }

  return runMutation(
    ["/compliance/reports", `/compliance/reports/${id}`],
    (token) =>
      updateSuspiciousReport(token, id, {
        status: status as (typeof SUSPICIOUS_REPORT_STATUSES)[number],
      }),
    { authorize: canInspectCompliance, okKey: "toast.verificationReportComplete" });
}
