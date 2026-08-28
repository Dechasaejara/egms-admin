import {
  activateUserAction,
  assignRolesAction,
  deleteUserAction,
  removeRoleAction,
  revokeSessionsAction,
  suspendUserAction,
  updateUserAction,
} from "@/lib/actions/users";
import { listAdminRoles } from "@/lib/api/admin";
import { getUser, listUserSessions } from "@/lib/api/users";
import { USER_TYPES } from "@/lib/api/types";
import { displayName, hasAdminSystem, roleCodes } from "@/lib/auth/permissions";
import { Field } from "@/components/ui/Bilingual";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryRecord } from "@/lib/query";

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { user: actor } = await requireSession();
  const admin = hasAdminSystem(actor);
  const { id } = await params;
  const user = await queryRecord((token) => getUser(token, id));
  if (!user.ok) {
    return <PageFailure locale={locale} error={user.error} />;
  }
  const sessions = await query((token) => listUserSessions(token, id));
  const catalog = admin ? await query((token) => listAdminRoles(token)) : null;
  const roles = roleCodes(user.data);
  const assignedIds = new Set(
    (user.data.roles ?? []).map((role) => (typeof role === "string" ? role : role.id)),
  );
  const assignedCodes = new Set(roles);

  return (
    <div className="space-y-8">
      <PageHeader title={displayName(user.data)} description={user.data.email} />
      <StatusBadge status={user.data.status} />
      <MutationForm
        action={updateUserAction.bind(null, id)}
        locale={locale}
        className="card grid gap-4 p-5 sm:grid-cols-2"
      >
        <Field label={t(locale, "common.firstName")}>
          <input className="field" name="firstName" defaultValue={user.data.firstName} />
        </Field>
        <Field label={t(locale, "common.lastName")}>
          <input className="field" name="lastName" defaultValue={user.data.lastName} />
        </Field>
        <Field label={t(locale, "common.email")}>
          <input className="field" name="email" defaultValue={user.data.email} />
        </Field>
        <Field label={t(locale, "common.userType")}>
          <select className="field" name="userType" defaultValue={user.data.userType}>
            {USER_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </Field>
        <SubmitButton locale={locale} className="btn btn-ghost w-full sm:w-fit">
          {t(locale, "common.save")}
        </SubmitButton>
      </MutationForm>
      <section className="card flex flex-wrap gap-4 p-5">
        <WorkflowForm locale={locale} action={activateUserAction.bind(null, id)} label={t(locale, "common.activate")} />
        <WorkflowForm locale={locale} action={suspendUserAction.bind(null, id)} label={t(locale, "actions.suspend")} variant="danger" />
        <MutationForm locale={locale} action={revokeSessionsAction.bind(null, id)}>
          <SubmitButton locale={locale} className="btn btn-ghost">
            {t(locale, "users.revokeSessions")}
          </SubmitButton>
        </MutationForm>
        <ConfirmForm locale={locale} action={deleteUserAction.bind(null, id)}>
          <button className="btn btn-danger">{t(locale, "users.delete")}</button>
        </ConfirmForm>
      </section>
      <section className="card space-y-3 p-5">
        <h2 className="font-semibold">{t(locale, "users.roles")}</h2>
        <ul className="text-sm">
          {roles.map((role) => (
            <li key={role} className="flex items-center justify-between border-b border-hairline py-2">
              <span>{role}</span>
              <MutationForm locale={locale} action={removeRoleAction.bind(null, id, role)}>
                <SubmitButton locale={locale} className="btn btn-ghost">
                  {t(locale, "common.remove")}
                </SubmitButton>
              </MutationForm>
            </li>
          ))}
        </ul>
        {admin && catalog && !catalog.ok ? (
          <SectionFailure locale={locale} error={catalog.error} />
        ) : null}
        <MutationForm
          action={assignRolesAction.bind(null, id)}
          locale={locale}
          className="flex flex-col gap-3"
        >
          {admin && catalog?.ok ? (
            <fieldset className="space-y-2">
              <legend className="label">{t(locale, "users.roles")}</legend>
              {catalog.data.map((role) => (
                <label
                  key={role.id}
                  className="flex min-h-[var(--touch)] items-center gap-3 border-b border-hairline py-2 last:border-0"
                >
                  <input
                    type="checkbox"
                    name="roleIds"
                    value={role.id}
                    defaultChecked={assignedIds.has(role.id) || assignedCodes.has(role.code)}
                  />
                  <span>
                    <span className="font-medium">{role.name}</span>
                    <span className="ml-2 font-mono text-xs text-muted">{role.code}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          ) : (
            <input
              className="field"
              name="roleIds"
              placeholder={t(locale, "users.roleIds")}
              aria-label={t(locale, "users.roleIds")}
              required
            />
          )}
          <SubmitButton locale={locale} className="btn btn-ghost w-full sm:w-auto">
            {t(locale, "common.assign")}
          </SubmitButton>
        </MutationForm>
      </section>
      <section className="card p-5">
        <h2 className="mb-3 font-semibold">{t(locale, "users.sessions")}</h2>
        {sessions.ok ? (
          <ul className="text-sm text-ink-soft">
            {sessions.data.map((item) => (
              <li key={item.id}>
                {item.deviceName ?? item.id} · {item.ipAddress ?? "—"}
              </li>
            ))}
            {sessions.data.length === 0 ? <li>{t(locale, "users.noSessions")}</li> : null}
          </ul>
        ) : (
          <SectionFailure locale={locale} error={sessions.error} />
        )}
      </section>
    </div>
  );
}
