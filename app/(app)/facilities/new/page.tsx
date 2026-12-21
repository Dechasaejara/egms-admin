import { getRegions } from "@/lib/api/reference";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { CreateFacilityForm } from "@/components/forms/CreateFacilityForm";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canCreateFacility, canReadFacility } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { query, queryPublic } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function NewFacilityPage() {
  const { locale, session } = await loadPageBootstrap();
  const { user } = session;
  if (!canReadFacility(user) || !canCreateFacility(user)) {
    return <ForbiddenState locale={locale} />;
  }
  const [regions, organizations] = await Promise.all([
    queryPublic(() => getRegions()),
    query((token) => listOrganizationsForScopePicker(token)),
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
      <PageListShell>
      <CreateFacilityForm
        locale={locale}
        organizations={organizations}
        regions={regions.data}
      />
      </PageListShell>
    </>
  );
}
