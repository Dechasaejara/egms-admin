import { textField } from "@/lib/validation/form-data";

function text(formData: FormData, name: string) {
  return textField(formData, name);
}

function optionalNumber(formData: FormData, name: string) {
  const raw = text(formData, name);
  if (!raw) return 1;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : 1;
}

export function buildWorkflowDefinition(formData: FormData) {
  const description = text(formData, "definitionDescription");
  const version = optionalNumber(formData, "definitionVersion");
  return {
    ...(description ? { description } : {}),
    version,
  };
}

export function workflowDefinitionDefaults(definition?: unknown) {
  if (!definition || typeof definition !== "object" || Array.isArray(definition)) {
    return { description: "", version: 1 };
  }
  const record = definition as Record<string, unknown>;
  return {
    description: typeof record.description === "string" ? record.description : "",
    version: typeof record.version === "number" ? record.version : 1,
  };
}
