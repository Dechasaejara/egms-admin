import { ORGANIZATION_TYPES } from "@/lib/api/types";
import { createOrganizationAction } from "@/lib/actions/organizations";
import { getRegions } from "@/lib/api/reference";
import { GeoCascade } from "@/components/forms/GeoCascade";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryPublic } from "@/lib/query";

export default async function OnboardingPage() {
  await requireSession();
  const locale = await getLocale();
  const regions = await queryPublic(() => getRegions());
  if (!regions.ok) {
    return <PageFailure locale={locale} error={regions.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        icon="org"
        title={t(locale, "orgs.onboardTitle")}
        description={t(locale, "orgs.onboardBody")}
      />
      <MutationForm action={createOrganizationAction} locale={locale} className="page-panel space-y-5">
        <Field label={t(locale, "common.organizationType")}>
          <select className="field" name="organizationType" required>
            {ORGANIZATION_TYPES.map((type) => (
              <option key={type} value={type}>
                {type.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </Field>
        <BilingualField
          locale={locale}
          enName="legalNameEn"
          amName="legalNameAm"
          kind="legal"
          required
        />
        <Field label={t(locale, "common.tin")}>
          <input className="field" name="tin" required />
        </Field>
        <GeoCascade regions={regions.data} locale={locale} />
        <SubmitButton locale={locale}>{t(locale, "orgs.create")}</SubmitButton>
      </MutationForm>
    </>
  );
}
