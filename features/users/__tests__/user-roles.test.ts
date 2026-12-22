import { describe, expect, it } from "vitest";
import type { AdminRole, AuthUser } from "@/lib/api/types";
import { assignedRoles } from "@/features/users/user-roles";

const catalog: AdminRole[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    code: "super_admin",
    name: "Super Admin",
    isOrganizational: false,
  },
];

const baseUser: AuthUser = {
  id: "u1",
  username: "admin",
  email: "a@egms.gov.et",
  userType: "PLATFORM_ADMIN",
};

describe("assignedRoles", () => {
  it("resolves string role codes to catalog UUIDs", () => {
    const rows = assignedRoles(
      { ...baseUser, roles: ["super_admin"] },
      catalog,
    );
    expect(rows).toEqual([
      {
        id: "11111111-1111-4111-8111-111111111111",
        code: "super_admin",
        name: "Super Admin",
      },
    ]);
  });

  it("drops unmatched role codes so detail does not fetch /admin/roles/{code}", () => {
    const rows = assignedRoles(
      { ...baseUser, roles: ["missing_role"] },
      catalog,
    );
    expect(rows).toEqual([]);
  });
});
