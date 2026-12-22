import { updateFacilityAction } from "@/features/facilities/actions";
import type { Facility, Organization } from "@/lib/api/types";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { titleCase } from "@/lib/format";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function EditFacilityForm({
  locale,
  facility,
  organizations,
  modal = false,
}: {
  locale: Locale;
  facility: Facility;
  organizations: QueryResult<Organization[]>;
  modal?: boolean;
}) {
  const org = organizations.ok
    ? organizations.data.find((item) => item.id === facility.organizationId)
    : undefined;

  return (
    <MutationForm action={updateFacilityAction.bind(null, facility.id)} locale={locale}>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
          <Field label={t(locale, "common.organization")}>
            <input
              className="field"
              value={
                org
                  ? geoLabel({ nameEn: org.legalNameEn, nameAm: org.legalNameAm }, locale)
                  : facility.organizationId
              }
              readOnly
              disabled
            />
          </Field>
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "common.type")}>
            <input className="field" value={titleCase(facility.type)} readOnly disabled />
          </Field>
        </FormGridItem>
        <FormGridRow>
          <BilingualField
            locale={locale}
            enName="nameEn"
            amName="nameAm"
            enDefault={facility.nameEn}
            amDefault={facility.nameAm}
            required
          />
        </FormGridRow>
        <FormGridRow>
          <TextField
            label={t(locale, "common.address")}
            name="addressLine1"
            defaultValue={facility.addressLine1 ?? ""}
          />
        </FormGridRow>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
            {t(locale, "common.update")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
