import { createPartnerAction } from "@/features/distribution/actions";
import { DISTRIBUTION_PARTNER_TYPES } from "@/features/distribution/schemas";
import type { ReferenceItem } from "@/lib/api/types";
import { BilingualField } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function CreateDistributionPartnerForm({
  locale,
  organizationId,
  regions,
}: {
  locale: Locale;
  organizationId: string;
  regions: ReferenceItem[];
}) {
  return (
    <MutationForm
      action={createPartnerAction}
      locale={locale}
      className="grid gap-4 sm:grid-cols-2"
    >
      <input type="hidden" name="organizationId" value={organizationId} />
      <TextField
        label={t(locale, "common.code")}
        name="code"
        required
        className="font-mono"
      />
      <DropdownField
        locale={locale}
        label={t(locale, "ops.partnerType")}
        name="type"
        required
        options={DISTRIBUTION_PARTNER_TYPES.map((value) => ({
          value,
          label: value,
        }))}
      />
      <div className="sm:col-span-2">
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </div>
      {regions.length ? (
        <DropdownField
          locale={locale}
          label={t(locale, "nav.regions")}
          name="regionId"
          options={regions.map((region) => ({
            value: region.id,
            label: localizedLabel(locale, region.nameEn, region.nameAm),
          }))}
        />
      ) : null}
      <TextField
        label={t(locale, "ops.latitude")}
        name="latitude"
        type="number"
        step="any"
      />
      <TextField
        label={t(locale, "ops.longitude")}
        name="longitude"
        type="number"
        step="any"
      />
      <TextField
        label={t(locale, "ops.radiusKm")}
        name="distributionRadiusKm"
        type="number"
        min={0}
        step="any"
      />
      <SubmitButton locale={locale} className="col-span-full w-full sm:ml-auto sm:w-auto">
        {t(locale, "ops.newPartner")}
      </SubmitButton>
    </MutationForm>
  );
}
