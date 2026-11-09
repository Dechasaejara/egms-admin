import "server-only";

import { ALL_ORGANIZATIONS, scopeOrganizationId } from "@/lib/organization-scope";

/** Organization scope comes from the page URL only (`organizationId` query param). */
export async function resolveOrganizationScope(urlValue?: string) {
  if (!urlValue) return undefined;
  return scopeOrganizationId(urlValue);
}

/** Value for the organization dropdown: an id, or all when unset. */
export async function organizationScopeParam(urlValue?: string) {
  if (!urlValue) return ALL_ORGANIZATIONS;
  return urlValue;
}
