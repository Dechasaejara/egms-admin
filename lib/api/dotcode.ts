import "server-only";
import { apiListAll, apiPage, apiRequest, ApiError } from "@/lib/api/client";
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

export function listAllUidBatchMarks(token: string, id: string) {
  return apiListAll<StampMarkRow>(`/admin/uid-batches/${id}/marks`, { token });
}

export function listUidBatchMarksPage(token: string, id: string, page: number) {
  return apiPage<StampMarkRow>(`/admin/uid-batches/${id}/marks`, {
    token,
    query: { page, pageSize: 10 },
  });
}

export type StampMarkRequestOptions = {
  /** When `"svg"`, gateway returns printable SVG (pre-a00ec18 default that worked in admin). */
  artifact?: "svg";
};

/**
 * Mark by ExciseStamp **UUID only**.
 * Passing a human UID here causes Prisma P2023 / 500.
 */
export function getStampMark(
  token: string,
  stampId: string,
  options: StampMarkRequestOptions = {},
) {
  return apiRequest<StampMark>(`/stamps/${stampId}/mark`, {
    token,
    query: options.artifact === "svg" ? { artifact: "svg" } : undefined,
  });
}

/**
 * OpenAPI documents this route; many gateways do not mount it.
 * Prefer `getStampByUid` → `getStampMark(uuid)` (see `lib/dotcode-load.ts`).
 */
export function getStampMarkByUid(token: string, uid: string) {
  return apiRequest<StampMark>(`/stamps/uid/${encodeURIComponent(uid)}/mark`, {
    token,
  });
}

export function isMissingStampMark(error: unknown) {
  return error instanceof ApiError && error.status === 404;
}
