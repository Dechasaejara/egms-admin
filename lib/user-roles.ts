import type { AdminRole, AuthUser } from "@/lib/api/types";

export type AssignedRole = {
  id: string;
  code: string;
  name: string;
  organizationId?: string;
};

function roleOrganizationId(role: Record<string, unknown>) {
  const value =
    role.organizationId ??
    role.organization_id ??
    role.orgId ??
    role.org_id;
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export function assignedRoles(user: AuthUser, catalog: AdminRole[] = []): AssignedRole[] {
  const byCode = new Map(catalog.map((role) => [role.code, role]));
  const byId = new Map(catalog.map((role) => [role.id, role]));

  return (user.roles ?? [])
    .map((role) => {
      if (typeof role === "string") {
        const match = byCode.get(role) ?? byId.get(role);
        return {
          id: match?.id ?? role,
          code: match?.code ?? role,
          name: match?.name ?? role,
        };
      }
      const record = role as Record<string, unknown>;
      const id = role.id ?? role.code ?? "";
      const match = byId.get(id) ?? (role.code ? byCode.get(role.code) : undefined);
      return {
        id: match?.id ?? id,
        code: match?.code ?? role.code ?? role.id ?? "",
        name: match?.name ?? role.name ?? role.code ?? role.id ?? "",
        organizationId: roleOrganizationId(record),
      };
    })
    .filter((role) => role.id);
}
