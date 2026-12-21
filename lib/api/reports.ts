import "server-only";
import { randomUUID } from "crypto";
import { apiDownload, apiListAll, apiPage, apiRequest } from "@/lib/api/client";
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
    idempotencyKey: randomUUID(),
  });
}

export function listReportJobs(token: string, query?: { page?: number; pageSize?: number }) {
  return apiPage<ReportJob>("/reports/jobs", { token, query });
}

export function getReportJob(token: string, id: string) {
  return apiRequest<ReportJob>(`/reports/jobs/${encodeURIComponent(id)}`, { token });
}

export async function downloadReportJob(token: string, id: string) {
  const file = await apiDownload(`/reports/jobs/${encodeURIComponent(id)}/download`, {
    token,
  });
  return {
    ...file,
    filename: file.filename === "download" ? `report-${id}.csv` : file.filename,
  };
}
