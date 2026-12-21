"use client";

import type { Organization } from "@/lib/api/types";
import { geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { t, type Locale } from "@/lib/i18n";

export function UserAssignRolesOrganizationField({
  locale,
  organizations,
}: {
  locale: Locale;
  organizations: Organization[];
}) {
  return (
    <div>
      <DropdownField
        label={t(locale, "users.roleOrganization")}
        locale={locale}
        name="organizationId"
        defaultValue=""
        clearable={false}
        searchable
        placeholder={t(locale, "users.roleOrganizationNone")}
        options={[
          { value: "", label: t(locale, "users.roleOrganizationNone") },
          ...organizations.map((organization) => ({
            value: organization.id,
            label: geoLabel(
              { nameEn: organization.legalNameEn, nameAm: organization.legalNameAm },
              locale,
            ),
          })),
        ]}
      />
      <p className="mt-1 text-xs text-muted">{t(locale, "users.roleOrganizationHint")}</p>
    </div>
  );
}
