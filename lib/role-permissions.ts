import type { AdminPermission, AdminRole } from "@/lib/api/types";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function stringField(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function boolField(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "boolean") return value;
  }
  return undefined;
}

/** Normalize one permission row from role detail / catalog join shapes. */
export function normalizePermissionRow(raw: unknown): AdminPermission | null {
  if (typeof raw === "string") {
    const code = raw.trim();
    if (!code) return null;
    return { id: code, code, name: code };
  }

  const record = asRecord(raw);
  if (!record) return null;

  const nested = asRecord(record.permission) ?? asRecord(record.Permission);
  const source = nested ?? record;

  const id =
    stringField(source, "id", "permissionId", "permission_id") ??
    stringField(record, "id", "permissionId", "permission_id");
  const code =
    stringField(source, "code", "permissionCode", "permission_code") ??
    stringField(record, "code", "permissionCode", "permission_code") ??
    id;
  if (!id && !code) return null;

  const resolvedId = id ?? code!;
  const resolvedCode = code ?? id!;

  return {
    id: resolvedId,
    code: resolvedCode,
    name:
      stringField(source, "name", "displayName", "display_name") ??
      stringField(record, "name", "displayName", "display_name") ??
      resolvedCode,
    resource: stringField(source, "resource") ?? stringField(record, "resource"),
    action: stringField(source, "action") ?? stringField(record, "action"),
    description:
      stringField(source, "description", "allows") ??
      stringField(record, "description", "allows"),
    isSensitive:
      boolField(source, "isSensitive", "is_sensitive") ??
      boolField(record, "isSensitive", "is_sensitive"),
  };
}

function permissionIdsFromRole(role: AdminRole): string[] {
  const record = role as AdminRole & Record<string, unknown>;
  const raw =
    record.permissionIds ??
    record.permission_ids ??
    record.permissionID ??
    null;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

function permissionRowsFromRole(role: AdminRole): AdminPermission[] {
  const record = role as AdminRole & Record<string, unknown>;
  const raw = record.permissions ?? record.allowedPermissions ?? null;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => normalizePermissionRow(item))
    .filter((item): item is AdminPermission => Boolean(item));
}

/**
 * Wave 9 — `GET /admin/roles/:id` is Role + permissions.
 * Prefer embedded permission rows; fall back to ids/codes resolved via catalog.
 */
export function roleAssignedPermissions(
  role: AdminRole,
  catalog: AdminPermission[] = [],
): AdminPermission[] {
  const byId = new Map(catalog.map((item) => [item.id, item]));
  const byCode = new Map(catalog.map((item) => [item.code, item]));

  const embedded = permissionRowsFromRole(role);
  const ids = permissionIdsFromRole(role);

  const merged = new Map<string, AdminPermission>();

  for (const permission of embedded) {
    const match = byId.get(permission.id) ?? byCode.get(permission.code);
    const resolved = match
      ? { ...match, ...permission, id: match.id, code: match.code || permission.code }
      : permission;
    merged.set(resolved.id || resolved.code, resolved);
  }

  for (const key of ids) {
    const match = byId.get(key) ?? byCode.get(key);
    if (match) {
      merged.set(match.id, match);
      continue;
    }
    if (!merged.has(key)) {
      merged.set(key, { id: key, code: key, name: key });
    }
  }

  return [...merged.values()].sort((a, b) => a.code.localeCompare(b.code));
}

/** Selected catalog ids for the role create/edit checklist. */
export function roleSelectedPermissionIds(
  role: AdminRole,
  catalog: AdminPermission[] = [],
): Set<string> {
  const assigned = roleAssignedPermissions(role, catalog);
  const byCode = new Map(catalog.map((item) => [item.code, item.id]));
  const selected = new Set<string>();
  for (const permission of assigned) {
    selected.add(byCode.get(permission.code) ?? permission.id);
  }
  return selected;
}
