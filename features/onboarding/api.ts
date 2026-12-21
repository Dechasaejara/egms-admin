import "server-only";

import { getOrganizationTypes } from "@/lib/api/organizations";
import { getRegions } from "@/lib/api/reference";
import type { GeoNode, OrganizationType } from "@/lib/api/types";

export async function loadOnboardingLookups(): Promise<{
  regions: GeoNode[];
  organizationTypes: OrganizationType[] | undefined;
}> {
  const regions = await getRegions();
  let organizationTypes: OrganizationType[] | undefined;
  try {
    organizationTypes = await getOrganizationTypes();
  } catch {
    organizationTypes = undefined;
  }
  return { regions, organizationTypes };
}

export { getOrganizationTypes, getRegions };
