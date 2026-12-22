import type { ActionState } from "@/lib/actions/state";
import { textField } from "@/lib/validation/form-data";

export const REFERENCE_IMPORT_RESOURCES = [
  "region",
  "goods-category",
  "unit-of-measure",
  "language",
] as const;

export type ReferenceImportResource = (typeof REFERENCE_IMPORT_RESOURCES)[number];

function text(formData: FormData, name: string) {
  return textField(formData, name);
}

function optionalText(formData: FormData, name: string) {
  const value = text(formData, name);
  return value || undefined;
}

function optionalDate(formData: FormData, name: string) {
  const raw = text(formData, name);
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function optionalNumber(formData: FormData, name: string) {
  const raw = text(formData, name);
  if (!raw) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

function switchOn(formData: FormData, name: string) {
  return formData.get(name) === "on";
}

function effectiveFields(formData: FormData) {
  return {
    status: optionalText(formData, "status") ?? "ACTIVE",
    effectiveFrom: optionalDate(formData, "effectiveFrom"),
    effectiveTo: optionalDate(formData, "effectiveTo"),
  };
}

export function buildReferenceImportRow(
  resource: string,
  formData: FormData,
): { success: true; row: Record<string, unknown> } | ActionState {
  const code = text(formData, "code");
  if (!code) return { errorKey: "validation.requiredCode" };

  const effective = effectiveFields(formData);

  if (resource === "region") {
    const nameEn = text(formData, "nameEn");
    const nameAm = text(formData, "nameAm");
    if (!nameEn) return { errorKey: "validation.requiredNameEn" };
    if (!nameAm) return { errorKey: "validation.requiredNameAm" };
    return {
      success: true,
      row: { code, nameEn, nameAm, ...effective },
    };
  }

  if (resource === "language") {
    const name = text(formData, "name");
    if (!name) return { errorKey: "validation.requiredName" };
    return {
      success: true,
      row: {
        code,
        name,
        nativeName: optionalText(formData, "nativeName"),
        isPublic: switchOn(formData, "isPublic"),
        ...effective,
      },
    };
  }

  if (resource === "unit-of-measure") {
    const nameEn = text(formData, "nameEn");
    const nameAm = text(formData, "nameAm");
    if (!nameEn) return { errorKey: "validation.requiredNameEn" };
    if (!nameAm) return { errorKey: "validation.requiredNameAm" };
    return {
      success: true,
      row: {
        code,
        nameEn,
        nameAm,
        symbol: optionalText(formData, "symbol"),
        decimalScale: optionalNumber(formData, "decimalScale"),
        ...effective,
      },
    };
  }

  if (resource === "goods-category") {
    const nameEn = text(formData, "nameEn");
    const nameAm = text(formData, "nameAm");
    if (!nameEn) return { errorKey: "validation.requiredNameEn" };
    if (!nameAm) return { errorKey: "validation.requiredNameAm" };
    return {
      success: true,
      row: {
        code,
        nameEn,
        nameAm,
        parentId: optionalText(formData, "parentId"),
        descriptionEn: optionalText(formData, "descriptionEn"),
        descriptionAm: optionalText(formData, "descriptionAm"),
        isExciseable: switchOn(formData, "isExciseable"),
        ...effective,
      },
    };
  }

  return { errorKey: "admin.importResourceRequired" };
}
