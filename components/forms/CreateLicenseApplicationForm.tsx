import { createLicenseApplicationAction } from "@/lib/actions/licenses";
import type { LicenseType, Organization } from "@/lib/api/types";
import { geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SectionFailure } from "@/components/ui/QueryState";
import { licenseTypeValue } from "@/lib/format";
import type { QueryResult } from "@/lib/query";
import { licenseTypeLabel, t, type Locale } from "@/lib/i18n";

export function CreateLicenseApplicationForm({
  locale,
  organizations,
  licenseTypes,
  modal = true,
}: {
  locale: Locale;
  organizations: QueryResult<Organization[]>;
  licenseTypes: QueryResult<LicenseType[]>;
  modal?: boolean;
}) {
  const types = licenseTypes.ok ? licenseTypes.data : [];
  const canSubmit = licenseTypes.ok && types.length > 0;

  return (
    <MutationForm
      action={createLicenseApplicationAction}
      locale={locale}
      className={modal ? "grid gap-4" : "card flex flex-col gap-3 p-5 sm:flex-row sm:flex-wrap sm:items-end"}
      validateKey="licenseApplication"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      {!licenseTypes.ok ? (
        <SectionFailure locale={locale} error={licenseTypes.error} />
      ) : null}
      <DropdownField
        label={t(locale, "common.organization")}
        locale={locale}
        name="organizationId"
        required
        disabled={!canSubmit}
        placeholder={t(locale, "common.selectOrganization")}
        options={
          organizations.ok
            ? organizations.data.map((org) => ({
                value: org.id,
                label: geoLabel(
                  { nameEn: org.legalNameEn, nameAm: org.legalNameAm },
                  locale,
                ),
              }))
            : []
        }
      />
      <DropdownField
        label={t(locale, "licenses.licenseType")}
        locale={locale}
        name="licenseType"
        required
        disabled={!canSubmit}
        searchable={false}
        placeholder={t(locale, "common.selectType")}
        options={types.flatMap((type) => {
          const value = licenseTypeValue(type);
          if (!value) return [];
          return [{ value, label: licenseTypeLabel(locale, type) }];
        })}
      />
      {licenseTypes.ok && types.length === 0 ? (
        <p className="text-sm text-ink-soft">{t(locale, "licenses.emptyTypes")}</p>
      ) : null}
      <SubmitButton
        locale={locale}
        className={modal ? "w-full sm:ml-auto sm:w-auto" : undefined}
      >
        {t(locale, "licenses.newApplication")}
      </SubmitButton>
    </MutationForm>
  );
}
