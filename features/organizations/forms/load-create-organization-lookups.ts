"use server";

import { getOrganizationTypes } from "@/lib/api/organizations";
import { getRegions } from "@/lib/api/reference";
import type { GeoNode, OrganizationType } from "@/lib/api/types";
import { canCreateOrganization } from "@/lib/auth/permissions";
import { requireAdminPortalSession } from "@/lib/dal";
import { queryPublic, type QueryResult } from "@/lib/query";

export type CreateOrganizationLookups = {
  regions: GeoNode[];
  organizationTypes?: OrganizationType[];
};

export async function loadCreateOrganizationLookups(): Promise<
  QueryResult<CreateOrganizationLookups>
> {
  const session = await requireAdminPortalSession();
  if (!canCreateOrganization(session.user)) {
    return {
      ok: false,
      error: {
        message: "Forbidden",
        code: "FORBIDDEN",
        status: 403,
      },
    };
  }

  const [regions, organizationTypes] = await Promise.all([
    queryPublic(() => getRegions()),
    queryPublic(() => getOrganizationTypes()),
  ]);
  if (!regions.ok) return regions;

  return {
    ok: true,
    data: {
      regions: regions.data,
      organizationTypes: organizationTypes.ok
        ? organizationTypes.data
        : undefined,
    },
  };
}
