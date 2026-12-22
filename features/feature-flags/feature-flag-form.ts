import { textField } from "@/lib/validation/form-data";

function optionalText(formData: FormData, name: string) {
  const value = textField(formData, name).trim();
  return value || undefined;
}

export function buildFeatureFlagTargeting(formData: FormData) {
  const organizationId = optionalText(formData, "targetOrganizationId");
  const regionId = optionalText(formData, "targetRegionId");
  if (!organizationId && !regionId) return undefined;
  return {
    ...(organizationId ? { organizationId } : {}),
    ...(regionId ? { regionId } : {}),
  };
}

export function featureFlagTargetingDefaults(rules?: Record<string, unknown> | null) {
  if (!rules) return { organizationId: "", regionId: "" };
  return {
    organizationId: typeof rules.organizationId === "string" ? rules.organizationId : "",
    regionId: typeof rules.regionId === "string" ? rules.regionId : "",
  };
}
