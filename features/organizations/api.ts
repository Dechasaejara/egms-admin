import "server-only";
import type { AssignableRole } from "@/lib/api/organizations";
import type { AuthUser, Facility, IssuedLicense, LicenseApplication, Organization, OrganizationMember, Paginated, Product } from "@/lib/api/types";
import type { FeatureResult, QueryResult } from "@/lib/query";
import { listLicenseApplications, listLicenses } from "@/features/licenses/api";
import { createOrganizationInputSchema, listOrganizationsQuerySchema, organizationSchema, type ListOrganizationsQuery } from "@/features/organizations/schemas";
import { listFacilities } from "@/lib/api/facilities";
import { createOrganization, getOrganization, listAssignableMemberRoles, listOrganizationMembers, listOrganizationsPage, type CreateOrganizationInput } from "@/lib/api/organizations";
import { listProducts } from "@/lib/api/products";
import { canApproveOrganization, canManageOrganizationMembers, canReadOrganization, canUpdateOrganization } from "@/lib/auth/permissions";
import { query, queryRecord } from "@/lib/query";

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

export type OrganizationDetailModel = {
  org: Organization;
  members: QueryResult<OrganizationMember[]>;
  assignableRoles: QueryResult<AssignableRole[]>;
  facilities: QueryResult<Facility[]>;
  products: QueryResult<Product[]>;
  applications: QueryResult<LicenseApplication[]>;
  licenses: QueryResult<IssuedLicense[]>;
  canUpdate: boolean;
  canApprove: boolean;
};

export async function loadOrganizationDetailModel(
  id: string,
  actor: AuthUser,
): Promise<FeatureResult<OrganizationDetailModel>> {
  if (!canReadOrganization(actor)) {
    return { kind: "forbidden" };
  }

  const organization = await queryRecord((token) => getOrganization(token, id));
  if (!organization.ok) {
    return { kind: "error", error: organization.error };
  }

  const [members, assignableRoles, facilities, products, applications, licenses] =
    await Promise.all([
      query((token) => listOrganizationMembers(token, id)),
      query((token) => listAssignableMemberRoles(token, id)),
      query((token) => listFacilities(token, id)),
      query((token) => listProducts(token, id)),
      query((token) => listLicenseApplications(token, id)),
      query((token) => listLicenses(token, id)),
    ]);

  return {
    kind: "ok",
    data: {
      org: organization.data,
      members,
      assignableRoles,
      facilities,
      products,
      applications,
      licenses,
      canUpdate: canUpdateOrganization(actor),
      canApprove: canApproveOrganization(actor),
    },
  };
}

export type OrganizationMemberDetailModel = {
  org: Organization;
  member: OrganizationMember;
  canManage: boolean;
};

export async function loadOrganizationMemberDetailModel(
  organizationId: string,
  memberId: string,
  actor: AuthUser,
): Promise<FeatureResult<OrganizationMemberDetailModel | null>> {
  if (!canReadOrganization(actor)) {
    return { kind: "forbidden" };
  }

  const organization = await queryRecord((token) =>
    getOrganization(token, organizationId),
  );
  if (!organization.ok) {
    return { kind: "error", error: organization.error };
  }

  const members = await query((token) =>
    listOrganizationMembers(token, organizationId),
  );
  if (!members.ok) {
    return { kind: "error", error: members.error };
  }

  const member = members.data.find((item) => item.id === memberId);
  if (!member) {
    return { kind: "ok", data: null };
  }

  return {
    kind: "ok",
    data: {
      org: organization.data,
      member,
      canManage: canManageOrganizationMembers(actor),
    },
  };
}
