import { inviteMemberAction } from "@/lib/actions/organizations";
import type { AssignableRole } from "@/lib/api/organizations";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryFailure } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function InviteMemberForm({
  locale,
  organizationId,
  roles,
  rolesError,
}: {
  locale: Locale;
  organizationId: string;
  roles: AssignableRole[] | null;
  rolesError?: QueryFailure;
}) {
  return (
    <MutationForm
      action={inviteMemberAction.bind(null, organizationId)}
      locale={locale}
      className="page-form-grid"
    >
      <Field label={t(locale, "orgs.userId")}>
        <input className="field font-mono" name="userId" required />
      </Field>
      {rolesError ? (
        <div className="page-form-grid-span-2">
          <SectionFailure locale={locale} error={rolesError} />
        </div>
      ) : (
        <Field label={t(locale, "orgs.assignableRole")}>
          <select className="field" name="roleCode" required defaultValue="">
            <option value="" disabled>
              {t(locale, "orgs.assignableRolePlaceholder")}
            </option>
            {(roles ?? []).map((role) => (
              <option key={role.id} value={role.code}>
                {role.name} ({role.code})
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted">{t(locale, "orgs.assignableRoleHint")}</p>
        </Field>
      )}
      <SubmitButton locale={locale} className="page-form-grid-span-2 sm:w-fit">
        {t(locale, "orgs.invite")}
      </SubmitButton>
    </MutationForm>
  );
}
