import type { AdminPermission } from "@/lib/api/types";
import { PermissionsCatalogGrid } from "@/features/permissions/components/PermissionsCatalogGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { t, type Locale } from "@/lib/i18n";

/** Standalone permissions chrome — prefer Roles hub (`/roles?tab=permissions`). */
export function PermissionsListView({
  locale,
  rows,
  canCreate = false,
}: {
  locale: Locale;
  rows: AdminPermission[];
  canCreate?: boolean;
}) {
  return (
    <>
      <PageHeader
        title={t(locale, "admin.permissionsTitle")}
        description={t(locale, "admin.permissionsBody")}
        locale={locale}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: rows.length })}
          </span>
        }
      />
      <PageListShell>
        <PermissionsCatalogGrid locale={locale} rows={rows} canCreate={canCreate} />
      </PageListShell>
    </>
  );
}
