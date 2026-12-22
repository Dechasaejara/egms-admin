import "server-only";

import { listFacilities } from "@/lib/api/facilities";
import {
  listLicenseApplications,
  listLicenses,
} from "@/features/licenses/api";
import {
  getOrganization,
  listAssignableMemberRoles,
  listOrganizationMembers,
  type AssignableRole,
} from "@/lib/api/organizations";
import { listProducts } from "@/lib/api/products";
import type {
  AuthUser,
  Facility,
  IssuedLicense,
  LicenseApplication,
  Organization,
  OrganizationMember,
  Product,
} from "@/lib/api/types";
import {
  canApproveOrganization,
  canReadOrganization,
  canUpdateOrganization,
} from "@/lib/auth/permissions";
import {
  query,
  queryRecord,
  type FeatureResult,
  type QueryResult,
} from "@/lib/query";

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
