export const ALL_ORGANIZATIONS = "all";

export function scopeOrganizationId(value?: string) {
  if (!value || value === ALL_ORGANIZATIONS) return undefined;
  return value;
}
