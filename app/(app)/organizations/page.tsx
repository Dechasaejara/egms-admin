import { getRegions } from "@/lib/api/reference";
import { listOrganizations } from "@/lib/api/organizations";
import { CreateOrganizationForm } from "@/components/forms/CreateOrganizationForm";
import { EditOrganizationForm } from "@/components/forms/EditOrganizationForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { ServerGridSearch } from "@/components/ui/ServerGridSearch";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BilingualName } from "@/components/ui/Bilingual";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryPublic } from "@/lib/query";

export default async function OrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const locale = await getLocale();
  const { q } = await searchParams;
  const search = q?.trim() || undefined;
  const [organizations, regions] = await Promise.all([
    query((token) => listOrganizations(token, { search })),
    queryPublic(() => getRegions()),
  ]);
  if (!organizations.ok) {
    return <PageFailure locale={locale} error={organizations.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "orgs.title")}
        description={t(locale, "orgs.description")}
      />
      <div className="detail-list-shell">
        <DataGrid
          locale={locale}
          features={{ search: false, filters: true }}
          toolbar={
            <ServerGridSearch
              locale={locale}
              defaultValue={search ?? ""}
              placeholder={t(locale, "orgs.search")}
            />
          }
          exportFilename="egms-organizations"
          create={
            regions.ok
              ? {
                  label: t(locale, "orgs.register"),
                  title: t(locale, "orgs.onboardTitle"),
                  description: t(locale, "orgs.onboardBody"),
                  form: (
                    <CreateOrganizationForm
                      locale={locale}
                      regions={regions.data}
                      modal
                    />
                  ),
                }
              : undefined
          }
          edit={{
            title: t(locale, "orgs.editTitle"),
            description: t(locale, "orgs.editBody"),
            forms: Object.fromEntries(
              organizations.data.map((organization) => [
                organization.id,
                <EditOrganizationForm
                  key={organization.id}
                  locale={locale}
                  organization={organization}
                  modal
                />,
              ]),
            ),
          }}
          rowIds={organizations.data.map((org) => org.id)}
          viewHref="/organizations/{id}"
          columns={[
            t(locale, "orgs.title"),
            t(locale, "uid.orgCode"),
            t(locale, "common.tin"),
            t(locale, "common.type"),
            t(locale, "common.status"),
          ]}
          empty={
            search
              ? t(locale, "grid.noResults")
              : t(locale, "orgs.empty")
          }
          rows={organizations.data.map((org) => [
            <BilingualName key={org.id} en={org.legalNameEn} am={org.legalNameAm} locale={locale} />,
            org.organizationCode ?? "—",
            org.tin,
            titleCase(org.organizationType),
            <StatusBadge key={`${org.id}-s`} status={org.status} locale={locale} />,
          ])}
        />
      </div>
    </>
  );
}
