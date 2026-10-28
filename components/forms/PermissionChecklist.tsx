import type { AdminPermission } from "@/lib/api/types";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryFailure } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function PermissionChecklist({
  locale,
  permissions,
  permissionsError,
  selected,
  lockedCodes,
}: {
  locale: Locale;
  permissions: AdminPermission[] | null;
  permissionsError?: QueryFailure;
  selected?: ReadonlySet<string>;
  lockedCodes?: ReadonlySet<string>;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="label">{t(locale, "admin.permissions")}</legend>
      <p className="text-xs text-muted">{t(locale, "admin.permissionHint")}</p>
      {permissions ? (
        <div className="max-h-60 overflow-y-auto rounded-[var(--radius-card)] border border-hairline">
          {permissions.map((permission) => {
            const locked = lockedCodes?.has(permission.code) ?? false;
            const checked = locked || (selected?.has(permission.id) ?? false);
            return (
              <label
                key={permission.id}
                className="flex min-h-[var(--touch)] items-start gap-3 border-b border-hairline px-3 py-2 last:border-0"
              >
                {locked ? (
                  <input type="hidden" name="permissionIds" value={permission.id} />
                ) : null}
                <input
                  type="checkbox"
                  name="permissionIds"
                  value={permission.id}
                  defaultChecked={checked}
                  disabled={locked}
                  className="mt-1"
                />
                <span className="min-w-0">
                  <span className="block text-sm">
                    {permission.description || permission.name}
                  </span>
                  <span className="block font-mono text-xs text-muted">{permission.code}</span>
                </span>
              </label>
            );
          })}
        </div>
      ) : permissionsError ? (
        <SectionFailure locale={locale} error={permissionsError} />
      ) : null}
    </fieldset>
  );
}
