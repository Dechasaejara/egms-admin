import "server-only";

import { redirect } from "next/navigation";
import { ALL_ORGS_VALUE } from "@/lib/auth-cookies";
import { loadStampScopeOrganizations } from "@/lib/stamps/scope-organizations";
import { ALL_ORGANIZATIONS, scopeOrganizationId } from "@/lib/organization-scope";
import { getSelectedOrganizationId } from "@/lib/session";

type SearchParams = Record<string, string | string[] | undefined>;

function paramValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function ensureStampListOrganizationScope(
  token: string,
  pathname: string,
  searchParams: SearchParams,
): Promise<string | undefined> {
  const raw = paramValue(searchParams.organizationId);
  if (raw && raw !== ALL_ORGANIZATIONS) {
    const scoped = scopeOrganizationId(raw);
    if (scoped) return scoped;
  }

  const stored = await getSelectedOrganizationId();
  if (stored && stored !== ALL_ORGS_VALUE) {
    const scoped = scopeOrganizationId(stored);
    if (scoped) return scoped;
  }

  const orgs = await loadStampScopeOrganizations(token);
  const first = orgs[0]?.id;
  if (!first) return undefined;

  if (!raw || raw === ALL_ORGANIZATIONS) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (key === "organizationId") continue;
      const next = paramValue(value)?.trim();
      if (next) params.set(key, next);
    }
    params.set("organizationId", first);
    redirect(`${pathname}?${params.toString()}`);
  }

  return first;
}

export function stampListOrganizationParam(
  urlValue: string | undefined,
  organizationId: string | undefined,
) {
  if (urlValue && urlValue !== ALL_ORGANIZATIONS) return urlValue;
  return organizationId ?? "";
}
