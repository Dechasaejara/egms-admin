import type { AdminPermission } from "@/lib/api/types";
import { CreatePermissionForm } from "@/features/permissions/forms/CreatePermissionForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";

/** Permission catalog grid — embed under Access roles hub (no page chrome). */
export function PermissionsCatalogGrid({
  locale,
  rows,
  canCreate = false,
}: {
  locale: Locale;
  rows: AdminPermission[];
  canCreate?: boolean;
}) {
  return (
    <DataGrid
      locale={locale}
      features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
      caption={t(locale, "admin.permissionsTitle")}
      create={
        canCreate
          ? {
              label: t(locale, "admin.newPermission"),
              title: t(locale, "admin.newPermission"),
              description: t(locale, "admin.permissionsBody"),
              form: <CreatePermissionForm locale={locale} />,
            }
          : undefined
      }
      rowIds={rows.map((permission) => permission.id)}
      columns={[
        { id: "code", label: t(locale, "common.code") },
        { id: "allows", label: t(locale, "[REDACTED].permissionAllows") },
        { id: "resource", label: t(locale, "[REDACTED].resource") },
        { id: "action", label: t(locale, "[REDACTED].actionName") },
      ]}
      empty={t(locale, "admin.emptyPermissions")}
      rows={rows.map((permission) => [
        <span key={`${permission.id}-c`} className="font-mono font-medium">
          {permission.code}
        </span>,
        <span key={`${permission.id}-a`} className="access-perm-grid-allows">
          {permission.description?.trim() || permission.name}
        </span>,
        permission.resource ?? "—",
        permission.action ?? "—",
      ])}
    />
  );
}
