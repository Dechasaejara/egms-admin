import type { AdminRole, AuthUser } from "@/lib/api/types";

export type AssignedRole = {
  id: string;
  code: string;
  name: string;
};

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
      return {
        id: role.id ?? role.code ?? "",
        code: role.code ?? role.id ?? "",
        name: role.name ?? role.code ?? role.id ?? "",
      };
    })
    .filter((role) => role.id);
}
