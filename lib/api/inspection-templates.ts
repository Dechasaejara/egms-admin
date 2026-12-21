import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import type { InspectionTemplate, InspectionType } from "@/lib/api/types";

export type InspectionTemplateItemInput = {
  code: string;
  labelEn: string;
  labelAm: string;
  required: boolean;
};

export type InspectionTemplateStatusInput =
  | "ACTIVE"
  | "INACTIVE"
  | "SUSPENDED"
  | "ARCHIVED"
  | "DELETED";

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
    inspectionType: InspectionType;
    checklist: InspectionTemplateItemInput[];
    isDefault?: boolean;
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
    isDefault?: boolean;
    status?: InspectionTemplateStatusInput;
    checklist?: InspectionTemplateItemInput[];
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
