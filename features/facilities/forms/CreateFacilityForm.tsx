import { FACILITY_TYPES } from "@/lib/api/types";
import { createFacilityAction } from "@/features/facilities/actions";
import type { GeoNode, Organization } from "@/lib/api/types";
import { GeoCascade } from "@/components/forms/GeoCascade";
import { BilingualField, geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
  modalFormShellClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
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
  return (
    <MutationForm
      action={createFacilityAction}
      locale={locale}
      className={modalFormShellClass(modal, !modal)}
      validateKey="facility"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridRow>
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
        </FormGridRow>
        <FormGridRow>
          <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
        </FormGridRow>
        <FormGridItem span={6}>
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
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField label={t(locale, "common.address")} name="addressLine1" />
        </FormGridItem>
        <FormGridRow>
          <GeoCascade regions={regions} locale={locale} />
        </FormGridRow>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
            {t(locale, "facilities.add")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
