"use client";

import type { AuthUser } from "@/lib/api/types";
import type { ReferenceItem } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";
import { updateAccountProfileAction } from "@/features/account/actions";

export function AccountProfileForm({
  locale,
  user,
  languages,
}: {
  locale: Locale;
  user: AuthUser;
  languages: ReferenceItem[];
}) {
  return (
    <MutationForm
      locale={locale}
      action={updateAccountProfileAction}
      className="page-form-grid max-w-xl"
    >
      <Field label={t(locale, "common.phone")}>
        <input
          className="field"
          name="phone"
          type="tel"
          autoComplete="tel"
          defaultValue={user.phone ?? ""}
        />
      </Field>
      <Field label={t(locale, "account.middleName")}>
        <input className="field" name="middleName" defaultValue={user.middleName ?? ""} />
      </Field>
      <Field label={t(locale, "account.preferredLanguage")}>
        <select
          className="field"
          name="preferredLanguageId"
          defaultValue={user.preferredLanguageId ?? ""}
        >
          <option value="">{t(locale, "common.select")}</option>
          {languages.map((lang) => (
            <option key={lang.id} value={lang.id}>
              {lang.nameEn ?? lang.code ?? lang.id}
            </option>
          ))}
        </select>
      </Field>
      <SubmitButton locale={locale} className="page-form-grid-span-2 sm:w-fit">
        {t(locale, "common.save")}
      </SubmitButton>
    </MutationForm>
  );
}