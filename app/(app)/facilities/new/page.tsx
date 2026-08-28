import { FACILITY_TYPES } from "@/lib/api/types";
import { createFacilityAction } from "@/lib/actions/facilities";
import { getRegions } from "@/lib/api/reference";
import { GeoCascade } from "@/components/forms/GeoCascade";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { SelectWorkingOrg } from "@/components/ui/SelectWorkingOrg";
import { requireOrganizationPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryPublic } from "@/lib/query";

export default async function NewFacilityPage() {
  const locale = await getLocale();
  const scoped = await requireOrganizationPage();
  if (!scoped.ok) return <SelectWorkingOrg locale={locale} />;
  const { organization } = scoped;
  const regions = await queryPublic(() => getRegions());
  if (!regions.ok) {
    return <PageFailure locale={locale} error={regions.error} />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t(locale, "facilities.add")} description={organization.legalNameEn} />
      <MutationForm action={createFacilityAction} locale={locale} className="card space-y-5 p-5 sm:p-6">
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
        <Field label={t(locale, "common.type")}>
          <select className="field" name="type" required>
            {FACILITY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t(locale, "common.address")}>
          <input className="field" name="addressLine1" />
        </Field>
        <GeoCascade regions={regions.data} locale={locale} />
        <SubmitButton locale={locale}>{t(locale, "facilities.add")}</SubmitButton>
      </MutationForm>
    </div>
  );
}
