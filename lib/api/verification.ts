import "server-only";
import { apiList, apiRequest } from "@/lib/api/client";
import type {
  SuspiciousReport,
  VerificationAnalytics,
  VerificationResult,
  VerificationRiskConfig,
} from "@/lib/api/types";

export function verifyPublic(input: {
  identifier: string;
  channel?: "WEB" | "CITIZEN_MOBILE";
  latitude?: number;
  longitude?: number;
  deviceId?: string;
}) {
  return apiRequest<VerificationResult>("/public/verify", {
    method: "POST",
    body: { ...input, channel: input.channel ?? "WEB" },
  });
}

export function verifyField(
  token: string,
  input: {
    identifier: string;
    latitude?: number;
    longitude?: number;
    deviceId?: string;
  },
) {
  return apiRequest<VerificationResult>("/field/verify", {
    method: "POST",
    token,
    body: input,
  });
}

export function createSuspiciousReport(input: {
  identifier: string;
  reason: string;
  description?: string;
  evidenceReference?: string;
  channel?: "WEB" | "CITIZEN_MOBILE";
}) {
  return apiRequest<SuspiciousReport>("/public/suspicious-reports", {
    method: "POST",
    body: { ...input, channel: input.channel ?? "WEB" },
  });
}

export function getSuspiciousReportStatus(publicReference: string) {
  return apiRequest<SuspiciousReport>(
    `/public/suspicious-reports/${encodeURIComponent(publicReference)}`,
  );
}

export function listSuspiciousReports(token: string, status?: string) {
  return apiList<SuspiciousReport>("/compliance/suspicious-reports", {
    token,
    query: { status: status || undefined },
  });
}

export function updateSuspiciousReport(
  token: string,
  id: string,
  status: string,
) {
  return apiRequest<SuspiciousReport>(`/compliance/suspicious-reports/${id}`, {
    method: "PATCH",
    token,
    body: { status },
  });
}

export function getVerificationRiskConfig(token: string) {
  return apiRequest<VerificationRiskConfig>("/admin/verification-risk-config", {
    token,
  });
}

export function updateVerificationRiskConfig(
  token: string,
  input: VerificationRiskConfig,
) {
  return apiRequest<VerificationRiskConfig>("/admin/verification-risk-config", {
    method: "PATCH",
    token,
    body: input,
  });
}

export function getVerificationAnalytics(token: string, days?: number) {
  return apiRequest<VerificationAnalytics>("/admin/verification-analytics", {
    token,
    query: { days },
  });
}
