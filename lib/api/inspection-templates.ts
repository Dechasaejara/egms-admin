import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import type { InspectionTemplate } from "@/lib/api/types";

export function listInspectionTemplates(token: string) {
  return apiListAll<InspectionTemplate>("/admin/inspection-templates", { token });
}

export function getInspectionTemplate(token: string, id: string) {
  return apiRequest<InspectionTemplate>(`/admin/inspection-templates/${id}`, { token });
}

export function createInspectionTemplate(
  token: string,
  input: {
    code: string;
    nameEn: string;
    nameAm: string;
    inspectionType: string;
    isDefault?: boolean;
    checklist?: InspectionTemplate["checklist"];
  },
) {
  return apiRequest<InspectionTemplate>("/admin/inspection-templates", {
    method: "POST",
    token,
    body: input,
  });
}

export function updateInspectionTemplate(
  token: string,
  id: string,
  input: {
    nameEn?: string;
    nameAm?: string;
    inspectionType?: string;
    isDefault?: boolean;
    status?: string;
    checklist?: InspectionTemplate["checklist"];
  },
) {
  return apiRequest<InspectionTemplate>(`/admin/inspection-templates/${id}`, {
    method: "PUT",
    token,
    body: input,
  });
}

export function deleteInspectionTemplate(token: string, id: string) {
  return apiRequest<InspectionTemplate>(`/admin/inspection-templates/${id}`, {
    method: "DELETE",
    token,
  });
}
