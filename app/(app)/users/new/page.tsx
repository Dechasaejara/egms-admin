import { USER_TYPES } from "@/lib/api/types";
import { createUserAction } from "@/lib/actions/users";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireSession, resolveOrganization } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export default async function NewUserPage() {
  await requireSession();
  const locale = await getLocale();
  const { organization } = await resolveOrganization();
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader title={t(locale, "users.create")} />
      <MutationForm action={createUserAction} locale={locale} className="card space-y-4 p-5 sm:p-6">
        <Field label={t(locale, "common.username")}>
          <input className="field" name="username" required />
        </Field>
        <Field label={t(locale, "common.email")}>
          <input className="field" name="email" type="email" required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t(locale, "common.firstName")}>
            <input className="field" name="firstName" required />
          </Field>
          <Field label={t(locale, "common.lastName")}>
            <input className="field" name="lastName" required />
          </Field>
        </div>
        <Field label={t(locale, "common.userType")}>
          <select className="field" name="userType" required>
            {USER_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t(locale, "users.orgIdOptional")}>
          <input className="field" name="organizationId" defaultValue={organization?.id ?? ""} />
        </Field>
        <SubmitButton locale={locale}>{t(locale, "users.create")}</SubmitButton>
      </MutationForm>
    </div>
  );
}
