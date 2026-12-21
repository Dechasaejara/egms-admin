import "server-only";

import {
  getOrganization,
  listOrganizationMembers,
} from "@/lib/api/organizations";
import type {
  AuthUser,
  Organization,
  OrganizationMember,
} from "@/lib/api/types";
import {
  canManageOrganizationMembers,
  canReadOrganization,
} from "@/lib/auth/permissions";
import {
  query,
  queryRecord,
  type FeatureResult,
} from "@/lib/query";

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
