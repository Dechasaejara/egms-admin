import { getRegions } from "@/lib/api/reference";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { CreateFacilityForm } from "@/components/forms/CreateFacilityForm";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryPublic } from "@/lib/query";

export default async function NewFacilityPage() {
  const locale = await getLocale();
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
