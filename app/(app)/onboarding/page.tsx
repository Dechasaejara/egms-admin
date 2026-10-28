import { getRegions } from "@/lib/api/reference";
import { getOrganizationTypes } from "@/lib/api/organizations";
import { CreateOrganizationForm } from "@/components/forms/CreateOrganizationForm";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryPublic } from "@/lib/query";

export default async function OnboardingPage() {
  await requireSession();
  const locale = await getLocale();
  const [regions, organizationTypes] = await Promise.all([
    queryPublic(() => getRegions()),
    queryPublic(() => getOrganizationTypes()),
  ]);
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
      <PageListShell>
      <CreateOrganizationForm
        locale={locale}
        regions={regions.data}
        organizationTypes={organizationTypes.ok ? organizationTypes.data : undefined}
      />
      </PageListShell>
    </>
  );
}
