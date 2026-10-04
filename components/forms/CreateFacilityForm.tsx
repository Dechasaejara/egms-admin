import { FACILITY_TYPES } from "@/lib/api/types";
import { createFacilityAction } from "@/lib/actions/facilities";
import type { GeoNode, Organization } from "@/lib/api/types";
import { GeoCascade } from "@/components/forms/GeoCascade";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { filterManufacturerOrganizations } from "@/lib/org-type";
import { titleCase } from "@/lib/format";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function CreateFacilityForm({
  locale,
  organizations,
  regions,
  modal = false,
}: {
  locale: Locale;
  organizations: QueryResult<Organization[]>;
  regions: GeoNode[];
  modal?: boolean;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <MutationForm
      action={createFacilityAction}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-panel page-form-grid"}
      validateKey="facility"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <DropdownField
        label={t(locale, "common.organization")}
        locale={locale}
        name="organizationId"
        required
        placeholder={t(locale, "common.selectOrganization")}
        options={
          organizations.ok
            ? filterManufacturerOrganizations(organizations.data).map((org) => ({
                value: org.id,
                label: geoLabel(
                  { nameEn: org.legalNameEn, nameAm: org.legalNameAm },
                  locale,
                ),
              }))
            : []
        }
      />
      <div className={span2}>
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </div>
      <DropdownField
        label={t(locale, "common.type")}
        locale={locale}
        name="type"
        required
        options={FACILITY_TYPES.map((type) => ({
          value: type,
          label: titleCase(type),
        }))}
      />
      <Field label={t(locale, "common.address")}>
        <input className="field" name="addressLine1" />
      </Field>
      <div className={span2}>
        <GeoCascade regions={regions} locale={locale} />
      </div>
      <SubmitButton
        locale={locale}
        className={
          modal
            ? "col-span-full w-full sm:ml-auto sm:w-auto"
            : `${span2} w-full sm:w-fit`
        }
      >
        {t(locale, "facilities.add")}
      </SubmitButton>
    </MutationForm>
  );
}
