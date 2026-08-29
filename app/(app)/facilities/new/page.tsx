import { FACILITY_TYPES } from "@/lib/api/types";
import { createFacilityAction } from "@/lib/actions/facilities";
import { getRegions } from "@/lib/api/reference";
import { listOrganizations } from "@/lib/api/organizations";
import { GeoCascade } from "@/components/forms/GeoCascade";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryPublic } from "@/lib/query";

export default async function NewFacilityPage() {
  const locale = await getLocale();
  const [regions, organizations] = await Promise.all([
    queryPublic(() => getRegions()),
    query((token) => listOrganizations(token)),
  ]);
  if (!regions.ok) {
    return <PageFailure locale={locale} error={regions.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "facilities.add")}
        description={t(locale, "facilities.platformDescription")}
      />
      <MutationForm action={createFacilityAction} locale={locale} className="page-panel page-form-grid">
        <Field label={t(locale, "common.organization")}>
          <select className="field" name="organizationId" required>
            <option value="">{t(locale, "common.selectOrganization")}</option>
            {organizations.ok
              ? organizations.data.map((org) => (
                  <option key={org.id} value={org.id}>
                    {geoLabel(
                      { nameEn: org.legalNameEn, nameAm: org.legalNameAm },
                      locale,
                    )}
                  </option>
                ))
              : null}
          </select>
        </Field>
        <div className="page-form-grid-span-2">
          <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
        </div>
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
        <div className="page-form-grid-span-2">
          <GeoCascade regions={regions.data} locale={locale} />
        </div>
        <SubmitButton locale={locale} className="page-form-grid-span-2 w-full sm:w-fit">
          {t(locale, "facilities.add")}
        </SubmitButton>
      </MutationForm>
    </>
  );
}
