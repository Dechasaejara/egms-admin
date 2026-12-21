import { getRegions } from "@/lib/api/reference";
import { getOrganizationTypes } from "@/lib/api/organizations";
import { CreateOrganizationForm } from "@/features/organizations/forms/CreateOrganizationForm";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { t } from "@/lib/i18n";
import { queryPublic } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function OnboardingPage() {
  const { locale } = await loadPageBootstrap();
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
