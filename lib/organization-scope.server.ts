import "server-only";

import { ALL_ORGS_VALUE } from "@/lib/auth-cookies";
import { ALL_ORGANIZATIONS, scopeOrganizationId } from "@/lib/organization-scope";
import { getSelectedOrganizationId } from "@/lib/session";

function cookieOrganizationId(value?: string) {
  if (!value || value === ALL_ORGS_VALUE || value === ALL_ORGANIZATIONS) return undefined;
  return value;
}

/** URL scope wins. Otherwise the header organization cookie applies. */
export async function resolveOrganizationScope(urlValue?: string) {
  if (urlValue) return scopeOrganizationId(urlValue);
  return cookieOrganizationId(await getSelectedOrganizationId());
}

/** Value for the organization dropdown: an id, or all. */
export async function organizationScopeParam(urlValue?: string) {
  if (urlValue) return urlValue;
  const cookie = await getSelectedOrganizationId();
  if (!cookie || cookie === ALL_ORGS_VALUE || cookie === ALL_ORGANIZATIONS) {
    return ALL_ORGANIZATIONS;
  }
  return cookie;
}
