import { updateFacilityAction } from "@/lib/actions/facilities";
import type { Facility, Organization } from "@/lib/api/types";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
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
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";
  const org = organizations.ok
    ? organizations.data.find((item) => item.id === facility.organizationId)
    : undefined;

  return (
    <MutationForm
      action={updateFacilityAction.bind(null, facility.id)}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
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
      <Field label={t(locale, "common.type")}>
        <input className="field" value={titleCase(facility.type)} readOnly disabled />
      </Field>
      <div className={span2}>
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          enDefault={facility.nameEn}
          amDefault={facility.nameAm}
          required
        />
      </div>
      <div className={span2}>
        <Field label={t(locale, "common.address")}>
          <input
            className="field"
            name="addressLine1"
            defaultValue={facility.addressLine1 ?? ""}
          />
        </Field>
      </div>
      <SubmitButton
        locale={locale}
        className={
          modal ? "col-span-full w-full sm:ml-auto sm:w-auto" : `${span2} sm:w-fit`
        }
      >
        {t(locale, "common.update")}
      </SubmitButton>
    </MutationForm>
  );
}
