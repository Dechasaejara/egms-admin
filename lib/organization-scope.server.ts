import "server-only";

import { ALL_ORGS_VALUE } from "@/lib/auth-cookies";
import { ALL_ORGANIZATIONS, scopeOrganizationId } from "@/lib/organization-scope";
import { getSelectedOrganizationId } from "@/lib/session";

function scopeFromStoredId(stored?: string | null) {
  if (!stored || stored === ALL_ORGS_VALUE) return undefined;
  return scopeOrganizationId(stored);
}

function paramFromStoredId(stored?: string | null) {
  if (!stored || stored === ALL_ORGS_VALUE) return ALL_ORGANIZATIONS;
  return stored;
}

/**
 * Org scope for list APIs: URL `organizationId` wins (shareable), else httpOnly `egms_org` cookie.
 * No extra gateway calls — cookie is already on the request.
 */
export async function resolveOrganizationScope(urlValue?: string) {
  const fromUrl = scopeOrganizationId(urlValue);
  if (fromUrl) return fromUrl;
  if (urlValue === ALL_ORGANIZATIONS) return undefined;
  return scopeFromStoredId(await getSelectedOrganizationId());
}

/** Value for {@link OrganizationScopeFilter}: URL, else cookie, else All. */
export async function organizationScopeParam(urlValue?: string) {
  if (urlValue?.trim()) {
    return urlValue.trim() === ALL_ORGANIZATIONS ? ALL_ORGANIZATIONS : urlValue.trim();
  }
  return paramFromStoredId(await getSelectedOrganizationId());
}
