import type { Organization, OrganizationType } from "@/lib/api/types";

function resolveType(
  org: Pick<Organization, "organizationType"> | OrganizationType | undefined,
): OrganizationType | undefined {
  if (!org) return undefined;
  return typeof org === "string" ? org : org.organizationType;
}

export function isManufacturerOrg(
  org: Pick<Organization, "organizationType"> | OrganizationType | undefined,
) {
  return resolveType(org) === "MANUFACTURER";
}

export function isImporterOrg(
  org: Pick<Organization, "organizationType"> | OrganizationType | undefined,
) {
  return resolveType(org) === "IMPORTER";
}

export function stampOrderLocationKind(
  org: Pick<Organization, "organizationType"> | undefined,
) {
  return isImporterOrg(org) ? ("port" as const) : ("facility" as const);
}

export function filterManufacturerOrganizations(organizations: Organization[]) {
  return organizations.filter(isManufacturerOrg);
}
