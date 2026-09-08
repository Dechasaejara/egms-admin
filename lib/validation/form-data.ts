import type { ActionState } from "@/lib/actions/state";
import { sanitizeUidComponentsForCreate } from "@/lib/validation/uid-components";
import type { UidComponent } from "@/lib/api/types";

export function textField(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

export function optionalTextField(formData: FormData, name: string): string | undefined {
  const value = textField(formData, name);
  return value || undefined;
}

export function optionalNumberField(
  formData: FormData,
  name: string,
): number | undefined {
  const raw = textField(formData, name);
  if (!raw) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

export function requireText(
  formData: FormData,
  name: string,
  errorKey: string,
): ActionState | null {
  if (!textField(formData, name)) {
    return { errorKey };
  }
  return null;
}

export function requireTextValue(
  formData: FormData,
  name: string,
  errorKey: string,
): string | ActionState {
  const value = textField(formData, name);
  if (!value) return { errorKey };
  return value;
}

export function requireAll(
  formData: FormData,
  fields: Array<{ name: string; errorKey: string }>,
): ActionState | null {
  for (const field of fields) {
    const error = requireText(formData, field.name, field.errorKey);
    if (error) return error;
  }
  return null;
}

export function requirePositiveNumber(
  formData: FormData,
  name: string,
  errorKey: string,
): number | ActionState {
  const value = Number(textField(formData, name));
  if (!Number.isFinite(value) || value < 1) {
    return { errorKey };
  }
  return value;
}

export function parseJsonField(
  raw: string,
  errorKey: string,
): { success: true; value: unknown } | ActionState {
  try {
    return { success: true, value: JSON.parse(raw || "null") };
  } catch {
    return { errorKey };
  }
}

export function parseUidComponentsField(
  formData: FormData,
): { success: true; value: UidComponent[] } | ActionState {
  const parsed = parseJsonField(
    String(formData.get("componentsJson") ?? "[]"),
    "uid.invalidJson",
  );
  if (!("success" in parsed)) return parsed;
  if (!Array.isArray(parsed.value)) {
    return { errorKey: "uid.invalidJson" };
  }
  const components = sanitizeUidComponentsForCreate(parsed.value);
  if (!components.length) {
    return { errorKey: "validation.componentsRequired" };
  }
  return { success: true, value: components };
}

export function validateMinMaxLength(
  formData: FormData,
): ActionState | null {
  const minLength = optionalNumberField(formData, "minLength");
  const maxLength = optionalNumberField(formData, "maxLength");
  if (
    minLength != null &&
    maxLength != null &&
    minLength > maxLength
  ) {
    return { errorKey: "validation.minMaxLength" };
  }
  return null;
}

export function validationDetails(messages: string[]): ActionState {
  return {
    errorKey: "validation.fixErrors",
    errorDetails: messages,
  };
}
