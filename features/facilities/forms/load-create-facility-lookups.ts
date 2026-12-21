"use server";

import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { getRegions } from "@/lib/api/reference";
import type { GeoNode, Organization } from "@/lib/api/types";
import { canCreateFacility, canReadFacility } from "@/lib/auth/permissions";
import { requireAdminPortalSession } from "@/lib/dal";
import { query, queryPublic, type QueryResult } from "@/lib/query";

export type CreateFacilityLookups = {
  regions: GeoNode[];
  organizations: QueryResult<Organization[]>;
};

export async function loadCreateFacilityLookups(): Promise<
  QueryResult<CreateFacilityLookups>
> {
  const session = await requireAdminPortalSession();
  if (!canReadFacility(session.user) || !canCreateFacility(session.user)) {
    return {
      ok: false,
      error: {
        message: "Forbidden",
        code: "FORBIDDEN",
        status: 403,
      },
    };
  }

  const [regions, organizations] = await Promise.all([
    queryPublic(() => getRegions()),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
  if (!regions.ok) return regions;

  return {
    ok: true,
    data: {
      regions: regions.data,
      organizations,
    },
  };
}
