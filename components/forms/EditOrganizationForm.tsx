import { updateOrganizationAction } from "@/lib/actions/organizations";
import type { Organization } from "@/lib/api/types";
import { ORGANIZATION_TYPES } from "@/lib/api/types";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function EditOrganizationForm({
  locale,
  organization,
  modal = false,
}: {
  locale: Locale;
  organization: Organization;
  modal?: boolean;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <MutationForm
      action={updateOrganizationAction.bind(null, organization.id)}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <input type="hidden" name="regionId" value={organization.regionId ?? ""} />
      <input type="hidden" name="zoneId" value={organization.zoneId ?? ""} />
      <input type="hidden" name="woredaId" value={organization.woredaId ?? ""} />
      <input type="hidden" name="kebeleId" value={organization.kebeleId ?? ""} />
      <DropdownField
        label={t(locale, "common.organizationType")}
        locale={locale}
        name="organizationType"
        required
        searchable={false}
        clearable={false}
        defaultValue={organization.organizationType}
        options={ORGANIZATION_TYPES.map((type) => ({
          value: type,
          label: titleCase(type),
        }))}
      />
      <Field label={t(locale, "common.tin")}>
        <input className="field font-mono" value={organization.tin} readOnly disabled />
      </Field>
      <div className={span2}>
        <BilingualField
          locale={locale}
          enName="legalNameEn"
          amName="legalNameAm"
          kind="legal"
          enDefault={organization.legalNameEn}
          amDefault={organization.legalNameAm}
          required
        />
      </div>
      <div className={span2}>
        <BilingualField
          locale={locale}
          enName="tradeNameEn"
          amName="tradeNameAm"
          kind="brand"
          enDefault={organization.tradeNameEn}
          amDefault={organization.tradeNameAm}
        />
      </div>
      <Field label={t(locale, "orgs.registrationNumber")}>
        <input
          className="field font-mono"
          name="registrationNumber"
          defaultValue={organization.registrationNumber ?? ""}
        />
      </Field>
      <Field label={t(locale, "orgs.website")}>
        <input
          className="field"
          name="website"
          type="url"
          defaultValue={organization.website ?? ""}
        />
      </Field>
      <Field label={t(locale, "common.email")}>
        <input
          className="field"
          name="contactEmail"
          type="email"
          defaultValue={organization.contactEmail ?? ""}
        />
      </Field>
      <Field label={t(locale, "orgs.contactPhone")}>
        <input
          className="field"
          name="contactPhone"
          defaultValue={organization.contactPhone ?? ""}
        />
      </Field>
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
