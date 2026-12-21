import "server-only";

import {
  createOrganization,
  getOrganization,
  listOrganizationsPage,
  type CreateOrganizationInput,
} from "@/lib/api/organizations";
import type { Organization, Paginated } from "@/lib/api/types";
import {
  createOrganizationInputSchema,
  listOrganizationsQuerySchema,
  organizationSchema,
  type ListOrganizationsQuery,
} from "@/features/organizations/schemas";

function logOrganizationParseFailure(scope: string, error: unknown) {
  console.error(`Organization ${scope} failed schema parse`, error);
}

function keepOrganization(scope: string, organization: Organization): Organization {
  const parsed = organizationSchema.safeParse(organization);
  if (!parsed.success) {
    logOrganizationParseFailure(scope, parsed.error.flatten());
  }
  return organization;
}

export async function listOrganizationsForFeature(
  token: string,
  filters: ListOrganizationsQuery | Record<string, unknown> = {},
): Promise<Paginated<Organization>> {
  const query = listOrganizationsQuerySchema.parse(filters);
  const page = await listOrganizationsPage(token, {
    search: query.search,
    status: query.status,
    organizationType: query.organizationType,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((organization) =>
      keepOrganization("list row", organization),
    ),
  };
}

export async function getOrganizationForFeature(
  token: string,
  id: string,
): Promise<Organization> {
  const organization = await getOrganization(token, id);
  return keepOrganization("detail", organization);
}

export function createOrganizationForFeature(
  token: string,
  input: CreateOrganizationInput,
) {
  return createOrganization(token, createOrganizationInputSchema.parse(input));
}

export {
  createOrganization,
  getOrganization,
  listOrganizationsPage,
} from "@/lib/api/organizations";
