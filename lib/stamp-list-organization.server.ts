import "server-only";

import { redirect } from "next/navigation";
import { ALL_ORGS_VALUE } from "@/lib/auth-cookies";
import { getStampHierarchy } from "@/lib/stamp-hierarchy";
import { loadStampScopeOrganizations } from "@/lib/stamps/scope-organizations";
import { ALL_ORGANIZATIONS, scopeOrganizationId } from "@/lib/organization-scope";
import { getSelectedOrganizationId } from "@/lib/session";

type SearchParams = Record<string, string | string[] | undefined>;

function paramValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function inventoryRedirect(
  pathname: string,
  searchParams: SearchParams,
  organizationId: string,
  batchId?: string,
): never {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "organizationId" || key === "batchId" || key === "page") continue;
    const next = paramValue(value)?.trim();
    if (next) params.set(key, next);
  }
  params.set("organizationId", organizationId);
  if (batchId) params.set("batchId", batchId);
  redirect(`${pathname}?${params.toString()}`);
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

/**
 * Inventory deep-links from orders/batches/jobs: resolve organization from the
 * stamp batch hierarchy (gateway), never cookie/first-org + foreign batchId.
 */
export async function ensureInventoryListOrganizationScope(
  token: string,
  searchParams: SearchParams,
): Promise<string | undefined> {
  const pathname = "/inventory";
  const batchId = paramValue(searchParams.batchId)?.trim() || undefined;

  if (batchId) {
    try {
      const hierarchy = await getStampHierarchy(token, { batchId });
      const orgFromBatch = hierarchy?.order?.organizationId;
      if (orgFromBatch) {
        const raw = paramValue(searchParams.organizationId);
        const urlOrg =
          raw && raw !== ALL_ORGANIZATIONS ? scopeOrganizationId(raw) : undefined;
        if (urlOrg !== orgFromBatch) {
          inventoryRedirect(pathname, searchParams, orgFromBatch, batchId);
        }
        return orgFromBatch;
      }
    } catch {
      /* batch missing / unauthorized — fall through to URL/cookie org */
    }
  }

  return ensureStampListOrganizationScope(token, pathname, searchParams);
}

export function stampListOrganizationParam(
  urlValue: string | undefined,
  organizationId: string | undefined,
) {
  if (urlValue && urlValue !== ALL_ORGANIZATIONS) return urlValue;
  return organizationId ?? "";
}
