import { listOrganizations } from "@/lib/api/organizations";
import { listAllFacilities } from "@/lib/platform-lists";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BilingualName } from "@/components/ui/Bilingual";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function FacilitiesPage() {
  const locale = await getLocale();
  const [facilities, organizations] = await Promise.all([
    query((token) => listAllFacilities(token)),
    query((token) => listOrganizations(token)),
  ]);
  if (!facilities.ok) {
    return <PageFailure locale={locale} error={facilities.error} />;
  }
  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "facilities.title")}
        description={t(locale, "facilities.platformDescription")}
        newButton={{ href: "/facilities/new", label: t(locale, "facilities.add") }}
      />
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        rowIds={facilities.data.map((facility) => facility.id)}
        viewHref="/facilities/{id}"
        editHref="/facilities/{id}"
        columns={[
          t(locale, "common.name"),
          t(locale, "common.organization"),
          t(locale, "common.type"),
          t(locale, "common.status"),
        ]}
        empty={t(locale, "facilities.empty")}
        rows={facilities.data.map((facility) => {
          const org = orgById.get(facility.organizationId);
          return [
            <BilingualName
              key={facility.id}
              en={facility.nameEn}
              am={facility.nameAm}
              locale={locale}
            />,
            <BilingualName
              key={`${facility.id}-o`}
              en={org?.legalNameEn ?? facility.organizationId}
              am={org?.legalNameAm}
              locale={locale}
            />,
            titleCase(facility.type),
            <StatusBadge key={`${facility.id}-s`} status={facility.status} locale={locale} />,
          ];
        })}
      />
    </>
  );
}
