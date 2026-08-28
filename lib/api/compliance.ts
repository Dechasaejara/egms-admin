import "server-only";
import { apiList, apiRequest, asReasonBody } from "@/lib/api/client";
import type { ComplianceAlert, ComplianceCase } from "@/lib/api/types";

export function listComplianceAlerts(
  token: string,
  filters: { status?: string; severity?: string } = {},
) {
  return apiList<ComplianceAlert>("/compliance/alerts", {
    token,
    query: filters,
  });
}

export function acknowledgeAlert(token: string, id: string) {
  return apiRequest<ComplianceAlert>(`/compliance/alerts/${id}/acknowledge`, {
    method: "POST",
    token,
  });
}

export function escalateAlert(token: string, id: string) {
  return apiRequest<ComplianceCase>(`/compliance/alerts/${id}/escalate`, {
    method: "POST",
    token,
  });
}

export function listComplianceCases(token: string, status?: string) {
  return apiList<ComplianceCase>("/compliance/cases", {
    token,
    query: { status: status || undefined },
  });
}

export function listOfficerCases(token: string, status?: string) {
  return apiList<ComplianceCase>("/compliance/officer/cases", {
    token,
    query: { status: status || undefined },
  });
}

export function assignCase(token: string, id: string, officerUserId: string) {
  return apiRequest<ComplianceCase>(`/compliance/cases/${id}/assign`, {
    method: "POST",
    token,
    body: { officerUserId },
  });
}

export function resolveCase(token: string, id: string, resolution: string) {
  return apiRequest<ComplianceCase>(`/compliance/cases/${id}/resolve`, {
    method: "POST",
    token,
    body: { resolution },
  });
}

export function closeCase(token: string, id: string, reason?: string) {
  return apiRequest<ComplianceCase>(`/compliance/cases/${id}/close`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}
