import { updatePartnerAction } from "@/lib/actions/operations";
import type { DistributionPartner, ReferenceItem } from "@/lib/api/types";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function EditDistributionPartnerForm({
  locale,
  organizationId,
  partner,
  regions,
}: {
  locale: Locale;
  organizationId: string;
  partner: DistributionPartner;
  regions: ReferenceItem[];
}) {
  return (
    <MutationForm
      action={updatePartnerAction.bind(null, organizationId, partner.id)}
      locale={locale}
      className="grid gap-4 sm:grid-cols-2"
    >
      <div className="sm:col-span-2">
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          enDefault={partner.nameEn}
          amDefault={partner.nameAm}
          required
        />
      </div>
      <DropdownField
        locale={locale}
        label={t(locale, "nav.regions")}
        name="regionId"
        defaultValue={partner.regionId}
        options={regions.map((region) => ({
          value: region.id,
          label: localizedLabel(locale, region.nameEn, region.nameAm),
        }))}
      />
      <Field label={t(locale, "ops.radiusKm")}>
        <input
          className="field"
          name="distributionRadiusKm"
          type="number"
          min={0}
          step="any"
          defaultValue={partner.distributionRadiusKm ?? ""}
        />
      </Field>
      <Field label={t(locale, "ops.latitude")}>
        <input className="field" name="latitude" type="number" step="any" defaultValue={partner.latitude ?? ""} />
      </Field>
      <Field label={t(locale, "ops.longitude")}>
        <input className="field" name="longitude" type="number" step="any" defaultValue={partner.longitude ?? ""} />
      </Field>
      <div className="sm:col-span-2">
        <Field label={t(locale, "common.address")}>
          <input className="field" name="addressLine1" defaultValue={partner.addressLine1 ?? ""} />
        </Field>
      </div>
      <SubmitButton locale={locale} className="col-span-full w-full sm:ml-auto sm:w-auto">
        {t(locale, "common.save")}
      </SubmitButton>
    </MutationForm>
  );
}
