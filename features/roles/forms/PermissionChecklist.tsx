"use client";

import { useMemo, useState } from "react";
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
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  const [checkedIds, setCheckedIds] = useState(() => {
    const next = new Set<string>(selected ? [...selected] : []);
    if (permissions && lockedCodes) {
      for (const permission of permissions) {
        if (lockedCodes.has(permission.code)) next.add(permission.id);
      }
    }
    return next;
  });

  const grouped = useMemo(() => {
    if (!permissions) return [] as Array<{ domain: string; items: AdminPermission[] }>;
    const filtered = permissions.filter((permission) => {
      if (!needle) return true;
      const hay = [
        permission.code,
        permission.name,
        permission.description,
        permission.resource,
        permission.action,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(needle);
    });
    const map = new Map<string, AdminPermission[]>();
    for (const permission of filtered) {
      const domain =
        permission.resource?.trim() ||
        (permission.code.includes(":") ? permission.code.split(":")[0]! : "other");
      const list = map.get(domain) ?? [];
      list.push(permission);
      map.set(domain, list);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([domain, items]) => ({
        domain,
        items: items.sort((a, b) => a.code.localeCompare(b.code)),
      }));
  }, [needle, permissions]);

  const visibleIds = useMemo(() => {
    const ids = new Set<string>();
    for (const group of grouped) {
      for (const item of group.items) ids.add(item.id);
    }
    return ids;
  }, [grouped]);

  return (
    <fieldset className="access-perm-fieldset">
      <legend className="label">{t(locale, "admin.permissions")}</legend>
      <p className="access-perm-hint">{t(locale, "admin.permissionHint")}</p>
      {permissions ? (
        <>
          {[...checkedIds]
            .filter((id) => !visibleIds.has(id))
            .map((id) => (
              <input key={`hidden-${id}`} type="hidden" name="permissionIds" value={id} />
            ))}
          <label className="access-perm-search">
            <span className="sr-only">{t(locale, "admin.permissionSearch")}</span>
            <input
              className="field"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t(locale, "admin.permissionSearch")}
              autoComplete="off"
            />
          </label>
          <div className="access-perm-list">
            {grouped.length === 0 ? (
              <p className="access-perm-empty">{t(locale, "admin.emptyPermissions")}</p>
            ) : (
              grouped.map(({ domain, items }) => (
                <section key={domain} className="access-perm-group">
                  <h3 className="access-perm-group-title">{domain}</h3>
                  <ul className="access-perm-group-list">
                    {items.map((permission) => {
                      const locked = lockedCodes?.has(permission.code) ?? false;
                      const checked = locked || checkedIds.has(permission.id);
                      return (
                        <li key={permission.id}>
                          <label className={`access-perm-row${locked ? " is-locked" : ""}`}>
                            {locked ? (
                              <input type="hidden" name="permissionIds" value={permission.id} />
                            ) : null}
                            <input
                              type="checkbox"
                              name={locked ? undefined : "permissionIds"}
                              value={permission.id}
                              checked={checked}
                              disabled={locked}
                              onChange={(event) => {
                                const on = event.target.checked;
                                setCheckedIds((prev) => {
                                  const next = new Set(prev);
                                  if (on) next.add(permission.id);
                                  else next.delete(permission.id);
                                  return next;
                                });
                              }}
                            />
                            <span className="access-perm-copy">
                              <span className="access-perm-allows">
                                {permission.description?.trim() || permission.name}
                              </span>
                              <span className="access-perm-code">{permission.code}</span>
                              {locked ? (
                                <span className="access-perm-lock-note">
                                  {t(locale, "admin.keepAdminSystem")}
                                </span>
                              ) : null}
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))
            )}
          </div>
        </>
      ) : permissionsError ? (
        <SectionFailure locale={locale} error={permissionsError} />
      ) : null}
    </fieldset>
  );
}
