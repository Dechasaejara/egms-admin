import { describe, expect, it } from "vitest";
import type { AdminPermission, AdminRole } from "@/lib/api/types";
import {
  roleAssignedPermissions,
  roleSelectedPermissionIds,
} from "@/lib/role-permissions";

const catalog: AdminPermission[] = [
  {
    id: "p1",
    code: "admin:system",
    name: "Admin system",
    description: "Full console",
    resource: "admin",
  },
  {
    id: "p2",
    code: "user:read",
    name: "Read users",
    description: "List users",
    resource: "user",
  },
];

const baseRole: AdminRole = {
  id: "r1",
  code: "super_admin",
  name: "Super admin",
};

describe("roleAssignedPermissions", () => {
  it("uses embedded permission objects from role detail", () => {
    const assigned = roleAssignedPermissions(
      {
        ...baseRole,
        permissions: [
          {
            id: "p1",
            code: "admin:system",
            name: "Admin system",
            description: "Full console",
          },
        ],
      },
      catalog,
    );
    expect(assigned.map((item) => item.code)).toEqual(["admin:system"]);
  });

  it("resolves permissionIds against the catalog", () => {
    const assigned = roleAssignedPermissions(
      { ...baseRole, permissionIds: ["p2"] },
      catalog,
    );
    expect(assigned.map((item) => item.code)).toEqual(["user:read"]);
  });

  it("accepts permission codes as strings", () => {
    const assigned = roleAssignedPermissions(
      {
        ...baseRole,
        permissions: ["admin:system", "user:read"] as unknown as AdminPermission[],
      },
      catalog,
    );
    expect(assigned.map((item) => item.code)).toEqual(["admin:system", "user:read"]);
  });

  it("accepts nested permission join rows", () => {
    const assigned = roleAssignedPermissions(
      {
        ...baseRole,
        permissions: [
          { permissionId: "p1", permission: catalog[0] },
        ] as unknown as AdminPermission[],
      },
      catalog,
    );
    expect(assigned.map((item) => item.id)).toEqual(["p1"]);
  });
});

describe("roleSelectedPermissionIds", () => {
  it("maps codes to catalog ids for the checklist", () => {
    const selected = roleSelectedPermissionIds(
      {
        ...baseRole,
        permissions: ["admin:system"] as unknown as AdminPermission[],
      },
      catalog,
    );
    expect([...selected]).toEqual(["p1"]);
  });
});
