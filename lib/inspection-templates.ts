import type { InspectionTemplate } from "@/lib/api/types";

export function defaultChecklistJson(template?: InspectionTemplate) {
  if (!template?.checklist?.length) return "[]";
  return JSON.stringify(template.checklist, null, 2);
}
