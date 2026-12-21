"use server";

import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  createInspectionTemplate,
  deleteInspectionTemplate,
  updateInspectionTemplate,
} from "@/lib/api/inspection-templates";
import type { InspectionChecklistItem } from "@/lib/api/types";
import { runMutation, type ActionState } from "@/lib/actions/state";
import {
  optionalTextField,
  requireAll,
  textField,
} from "@/lib/validation/form-data";

function parseChecklist(raw: string): InspectionChecklistItem[] | ActionState {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (!Array.isArray(parsed)) {
      return { errorKey: "admin.invalidChecklist" };
    }
    const items: InspectionChecklistItem[] = [];
    for (const row of parsed) {
      if (!row || typeof row !== "object") {
        return { errorKey: "admin.invalidChecklist" };
      }
      const record = row as Record<string, unknown>;
      const labelEn = String(record.labelEn ?? record.label ?? "").trim();
      if (!labelEn) return { errorKey: "admin.invalidChecklist" };
      items.push({
        code: typeof record.code === "string" ? record.code : undefined,
        labelEn,
        labelAm: typeof record.labelAm === "string" ? record.labelAm : undefined,
        required: record.required === true,
        position:
          typeof record.position === "number" && Number.isFinite(record.position)
            ? record.position
            : undefined,
      });
    }
    return items;
  } catch {
    return { errorKey: "admin.invalidChecklist" };
  }
}

function checklistFromForm(formData: FormData) {
  return parseChecklist(String(formData.get("checklistJson") ?? ""));
}

export async function createInspectionTemplateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "code", errorKey: "validation.requiredCode" },
    { name: "nameEn", errorKey: "validation.requiredNameEn" },
    { name: "nameAm", errorKey: "validation.requiredNameAm" },
    { name: "inspectionType", errorKey: "admin.inspectionTypeRequired" },
  ]);
  if (required) return required;

  const checklist = checklistFromForm(formData);
  if (!Array.isArray(checklist)) return checklist;

  return runMutation("/inspection-templates", (token) =>
    createInspectionTemplate(token, {
      code: textField(formData, "code"),
      nameEn: textField(formData, "nameEn"),
      nameAm: textField(formData, "nameAm"),
      inspectionType: textField(formData, "inspectionType"),
      isDefault: formData.get("isDefault") === "on",
      checklist: checklist.length ? checklist : undefined,
    }),
  { authorize: hasAdminSystem, okKey: "toast.inspectionTemplateSaved" });
}

export async function updateInspectionTemplateAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "nameEn", errorKey: "validation.requiredNameEn" },
    { name: "nameAm", errorKey: "validation.requiredNameAm" },
    { name: "inspectionType", errorKey: "admin.inspectionTypeRequired" },
  ]);
  if (required) return required;

  const checklist = checklistFromForm(formData);
  if (!Array.isArray(checklist)) return checklist;

  const input: Parameters<typeof updateInspectionTemplate>[2] = {
    nameEn: textField(formData, "nameEn"),
    nameAm: textField(formData, "nameAm"),
    inspectionType: textField(formData, "inspectionType"),
    isDefault: formData.get("isDefault") === "on",
    status: optionalTextField(formData, "status"),
    checklist: checklist.length ? checklist : undefined,
  };

  return runMutation("/inspection-templates", (token) =>
    updateInspectionTemplate(token, id, input),
  { authorize: hasAdminSystem, okKey: "toast.inspectionTemplateSaved" });
}

export async function deleteInspectionTemplateAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation("/inspection-templates", (token) =>
    deleteInspectionTemplate(token, id),
  { authorize: hasAdminSystem, okKey: "toast.inspectionTemplateDeleted" });
}
