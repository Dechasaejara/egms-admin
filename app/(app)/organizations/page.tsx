import { listOrganizations } from "@/lib/api/organizations";
import { DataGrid } from "@/components/ui/DataGrid";
import { FilterForm } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BilingualName } from "@/components/ui/Bilingual";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function OrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const locale = await getLocale();
  const { q } = await searchParams;
  const organizations = await query((token) =>
    listOrganizations(token, { search: q }),
  );
  if (!organizations.ok) {
    return <PageFailure locale={locale} error={organizations.error} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(locale, "orgs.title")}
        description={t(locale, "orgs.description")}
        newButton={{ href: "/onboarding", label: t(locale, "orgs.register") }}
      />
    
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        rowIds={organizations.data.map((org) => org.id)}
        viewHref="/organizations/{id}"
        editHref="/organizations/{id}"
        searchValues={organizations.data.map((org) =>
          [
            org.legalNameEn,
            org.legalNameAm,
            org.tin,
            org.organizationType,
            org.status,
          ]
            .filter(Boolean)
            .join(" "),
        )}
        columns={[
          t(locale, "orgs.title"),
          t(locale, "common.tin"),
          t(locale, "common.type"),
          t(locale, "common.status"),
        ]}
        empty={t(locale, "orgs.empty")}
        rows={organizations.data.map((org) => [
          <BilingualName key={org.id} en={org.legalNameEn} am={org.legalNameAm} locale={locale} />,
          org.tin,
          titleCase(org.organizationType),
          <StatusBadge key={`${org.id}-s`} status={org.status} />,
        ])}
      />
    </div>
  );
}
