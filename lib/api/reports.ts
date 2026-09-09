import "server-only";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import type {
  ReportDefinition,
  ReportJob,
  ReportRunInput,
  ReportRunResult,
} from "@/lib/api/types";

export function listReportDefinitions(token: string) {
  return apiListAll<ReportDefinition>("/reports/definitions", { token });
}

export function runReport(token: string, code: string, input: ReportRunInput) {
  return apiRequest<ReportRunResult>(`/reports/${encodeURIComponent(code)}/run`, {
    method: "POST",
    token,
    body: input,
  });
}

export function listReportJobs(token: string, query?: { page?: number; pageSize?: number }) {
  return apiPage<ReportJob>("/reports/jobs", { token, query });
}

export function getReportJob(token: string, id: string) {
  return apiRequest<ReportJob>(`/reports/jobs/${encodeURIComponent(id)}`, { token });
}

export async function downloadReportJob(token: string, id: string) {
  const BASE_URL =
    process.env.EGMS_API_BASE_URL ?? "https://egms1.onrender.com/api/v1";
  const response = await fetch(
    `${BASE_URL}/reports/jobs/${encodeURIComponent(id)}/download`,
    {
      headers: { Authorization: `Bearer ${token}`, Accept: "*/*" },
      cache: "no-store",
    },
  );
  if (!response.ok) {
    throw new Error(`Download failed (${response.status})`);
  }
  return {
    blob: await response.blob(),
    contentType: response.headers.get("content-type") ?? "application/octet-stream",
    filename:
      response.headers.get("content-disposition")?.match(/filename="?([^";]+)"?/)?.[1] ??
      `report-${id}.csv`,
  };
}
