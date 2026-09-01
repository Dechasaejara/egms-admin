import { updateRoleAction } from "@/lib/actions/admin";
import type { AdminPermission, AdminRole } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryFailure } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function EditRoleForm({
  locale,
  role,
  permissions,
  permissionsError,
  modal = false,
}: {
  locale: Locale;
  role: AdminRole;
  permissions: AdminPermission[] | null;
  permissionsError?: QueryFailure;
  modal?: boolean;
}) {
  const selected = new Set([
    ...(role.permissionIds ?? []),
    ...(role.permissions ?? []).map((permission) => permission.id),
  ]);
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <MutationForm
      action={updateRoleAction.bind(null, role.id)}
      locale={locale}
      className={modal ? "grid gap-4" : "page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" value={role.code} readOnly disabled />
      </Field>
      <Field label={t(locale, "common.name")}>
        <input className="field" name="name" defaultValue={role.name} required />
      </Field>
      <div className={span2}>
        <Field label={t(locale, "common.notes")}>
          <textarea
            className="field"
            name="description"
            rows={3}
            defaultValue={role.description ?? ""}
          />
        </Field>
      </div>
      <fieldset className={span2}>
        <legend className="label">{t(locale, "admin.permissions")}</legend>
        {permissions ? (
          <div className="max-h-60 overflow-y-auto rounded-[var(--radius)] border border-hairline">
            {permissions.map((permission) => (
              <label
                key={permission.id}
                className="flex min-h-[var(--touch)] items-start gap-3 border-b border-hairline px-3 py-2 last:border-0"
              >
                <input
                  type="checkbox"
                  name="permissionIds"
                  value={permission.id}
                  defaultChecked={selected.has(permission.id)}
                  className="mt-3"
                />
                <span>
                  <span className="font-mono text-sm">{permission.code}</span>
                  <span className="block text-xs text-muted">{permission.name}</span>
                </span>
              </label>
            ))}
          </div>
        ) : permissionsError ? (
          <SectionFailure locale={locale} error={permissionsError} />
        ) : null}
      </fieldset>
      <SubmitButton
        locale={locale}
        className={
          modal ? "col-span-full w-full sm:ml-auto sm:w-auto" : `${span2} w-full sm:w-fit`
        }
      >
        {t(locale, "common.update")}
      </SubmitButton>
    </MutationForm>
  );
}
