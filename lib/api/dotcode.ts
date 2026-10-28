import "server-only";
import { apiPage, apiRequest } from "@/lib/api/client";
import type { DotcodeStatus, StampMark, StampMarkRow } from "@/lib/api/types";

export function getDotcodeStatus(token: string) {
  return apiRequest<DotcodeStatus>("/admin/dotcode/status", { token });
}

export function runDotcodeSelfTest(token: string) {
  return apiRequest<{ ok?: boolean; profile?: string }>("/admin/dotcode/self-test", {
    method: "POST",
    token,
  });
}

export function listUidBatchMarks(token: string, id: string) {
  return apiPage<StampMarkRow>(`/admin/uid-batches/${id}/marks`, { token });
}

export function listUidBatchMarksPage(token: string, id: string, page: number) {
  return apiPage<StampMarkRow>(`/admin/uid-batches/${id}/marks`, {
    token,
    query: { page, pageSize: 10 },
  });
}

export function getStampMark(token: string, stampId: string) {
  return apiRequest<StampMark>(`/stamps/${stampId}/mark`, {
    token,
    query: { artifact: "svg" },
  });
}
