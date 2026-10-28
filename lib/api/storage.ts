import "server-only";
import { apiList, apiRequest } from "@/lib/api/client";
import type { StorageObject, StorageUploadInit } from "@/lib/api/types";

export type StorageResourceType =
  | "KYC"
  | "LICENSE_APPLICATION"
  | "PRODUCT"
  | "COMPLIANCE_EVIDENCE"
  | "INSPECTION"
  | "SUSPICIOUS_REPORT"
  | "REPORT_EXPORT"
  | "OTHER";

export function initStorageUpload(
  token: string,
  input: {
    organizationId: string;
    resourceType: StorageResourceType;
    resourceId?: string;
    fileName: string;
    contentType: string;
    contentLength: number;
  },
) {
  return apiRequest<StorageUploadInit>("/storage/uploads/init", {
    method: "POST",
    token,
    body: input,
  });
}

export function completeStorageUpload(
  token: string,
  objectId: string,
  input?: { checksumSha256?: string },
) {
  return apiRequest<StorageObject>(`/storage/uploads/${objectId}/complete`, {
    method: "POST",
    token,
    body: input ?? {},
  });
}

export function listStorageObjects(
  token: string,
  filters: {
    resourceType: StorageResourceType;
    resourceId: string;
  },
) {
  return apiList<StorageObject>("/storage/objects", {
    token,
    query: filters,
  });
}

export function cleanupExpiredUploads(token: string) {
  return apiRequest<unknown>("/admin/storage/cleanup-expired", {
    method: "POST",
    token,
  });
}

export function getStorageDownloadUrl(token: string, objectId: string) {
  return apiRequest<{ download: { url: string; expiresAt?: string } }>(
    `/storage/objects/${objectId}/download-url`,
    { token },
  );
}
