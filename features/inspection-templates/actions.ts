"use server";

import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  createInspectionTemplate,
  deleteInspectionTemplate,
  updateInspectionTemplate,
  type InspectionTemplateItemInput,
} from "@/features/inspection-templates/api";
import { INSPECTION_TYPES, type InspectionType } from "@/lib/api/types";
import {
  INSPECTION_TEMPLATE_STATUSES,
  type InspectionTemplateStatusValue,
} from "@/features/inspection-templates/schemas";
import { runMutation, type ActionState } from "@/lib/actions/state";
import {
  optionalTextField,
  requireAll,
  textField,
} from "@/lib/validation/form-data";

function parseChecklist(raw: string): InspectionTemplateItemInput[] | ActionState {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (!Array.isArray(parsed)) {
      return { errorKey: "admin.invalidChecklist" };
    }
    const items: InspectionTemplateItemInput[] = [];
    for (const row of parsed) {
      if (!row || typeof row !== "object") {
        return { errorKey: "admin.invalidChecklist" };
      }
      const record = row as Record<string, unknown>;
      const code = String(record.code ?? "").trim();
      const labelEn = String(record.labelEn ?? record.label ?? "").trim();
      const labelAm = String(record.labelAm ?? "").trim();
      if (!code || !labelEn || !labelAm) {
        return { errorKey: "admin.invalidChecklist" };  // pragma: allowlist secret
      }
      items.push({ code, labelEn, labelAm, required: record.required === true });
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

  const inspectionType = textField(formData, "inspectionType");
  if (!(INSPECTION_TYPES as readonly string[]).includes(inspectionType)) {
    return { errorKey: "admin.inspectionTypeRequired" };  // pragma: allowlist secret
  }

  const checklist = checklistFromForm(formData);
  if (!Array.isArray(checklist)) return checklist;

  return runMutation("/inspection-templates", (token) =>
    createInspectionTemplate(token, {
      code: textField(formData, "code"),
      nameEn: textField(formData, "nameEn"),
      nameAm: textField(formData, "nameAm"),
      inspectionType: inspectionType as InspectionType,
      isDefault: formData.get("isDefault") === "on",
      checklist,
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
  ]);
  if (required) return required;

  const status = optionalTextField(formData, "status");
  if (
    status &&
    !(INSPECTION_TEMPLATE_STATUSES as readonly string[]).includes(status)
  ) {
    return { errorKey: "validation.requiredStatus" };
  }

  const checklist = checklistFromForm(formData);
  if (!Array.isArray(checklist)) return checklist;

  const input: Parameters<typeof updateInspectionTemplate>[2] = {
    nameEn: textField(formData, "nameEn"),
    nameAm: textField(formData, "nameAm"),
    isDefault: formData.get("isDefault") === "on",
    status: status as InspectionTemplateStatusValue | undefined,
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
