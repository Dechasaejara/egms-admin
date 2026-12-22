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

function looksLikeRoleId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export function assignedRoles(user: AuthUser, catalog: AdminRole[] = []): AssignedRole[] {
  const byCode = new Map(
    catalog.flatMap((role) => {
      const entries: Array<[string, AdminRole]> = [[role.code, role]];
      if (role.code !== role.code.toLowerCase()) {
        entries.push([role.code.toLowerCase(), role]);
      }
      return entries;
    }),
  );
  const byId = new Map(catalog.map((role) => [role.id, role]));

  return (user.roles ?? [])
    .map((role) => {
      if (typeof role === "string") {
        const match =
          byCode.get(role) ??
          byCode.get(role.toLowerCase()) ??
          byId.get(role);
        /** Prefer catalog UUID — never treat a role code as a fetchable role id. */
        const id = match?.id ?? (looksLikeRoleId(role) ? role : "");
        if (!id) return null;
        return {
          id,
          code: match?.code ?? role,
          name: match?.name ?? role,
        };
      }
      const record = role as Record<string, unknown>;
      const rawId = typeof role.id === "string" ? role.id : "";
      const rawCode = typeof role.code === "string" ? role.code : "";
      const match =
        (rawId ? byId.get(rawId) : undefined) ??
        (rawCode
          ? (byCode.get(rawCode) ?? byCode.get(rawCode.toLowerCase()))
          : undefined);
      const fallbackId = looksLikeRoleId(rawId)
        ? rawId
        : looksLikeRoleId(rawCode)
          ? rawCode
          : "";
      const id = match?.id ?? fallbackId;
      if (!id) return null;
      return {
        id,
        code: match?.code ?? (rawCode || rawId),
        name: match?.name ?? role.name ?? (rawCode || rawId),
        organizationId: roleOrganizationId(record),
      };
    })
    .filter((role): role is AssignedRole => Boolean(role?.id));
}
