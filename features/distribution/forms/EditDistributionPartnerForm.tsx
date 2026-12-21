import { updatePartnerAction } from "@/features/distribution/actions";
import type { DistributionPartner, ReferenceItem } from "@/lib/api/types";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  MODAL_FORM_GRID_CLASS,
} from "@/components/ui/FormGrid";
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
    >
      <FormGrid className={MODAL_FORM_GRID_CLASS}>
        <FormGridRow>
          <BilingualField
            locale={locale}
            enName="nameEn"
            amName="nameAm"
            enDefault={partner.nameEn}
            amDefault={partner.nameAm}
            required
          />
        </FormGridRow>
        <FormGridItem span={6}>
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
        </FormGridItem>
        <FormGridItem span={6}>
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
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "ops.latitude")}>
            <input
              className="field"
              name="latitude"
              type="number"
              step="any"
              defaultValue={partner.latitude ?? ""}
            />
          </Field>
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "ops.longitude")}>
            <input
              className="field"
              name="longitude"
              type="number"
              step="any"
              defaultValue={partner.longitude ?? ""}
            />
          </Field>
        </FormGridItem>
        <FormGridRow>
          <Field label={t(locale, "common.address")}>
            <input className="field" name="addressLine1" defaultValue={partner.addressLine1 ?? ""} />
          </Field>
        </FormGridRow>
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale} className="w-full sm:w-auto">
            {t(locale, "common.save")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}