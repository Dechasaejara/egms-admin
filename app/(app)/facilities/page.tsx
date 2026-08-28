import { listFacilities } from "@/lib/api/facilities";
import { SelectWorkingOrg } from "@/components/ui/SelectWorkingOrg";
import { requireOrganizationPage } from "@/lib/dal";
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
  const scoped = await requireOrganizationPage();
  if (!scoped.ok) return <SelectWorkingOrg locale={locale} />;
  const { organization } = scoped;
  const facilities = await query((token) =>
    listFacilities(token, organization.id),
  );
  if (!facilities.ok) {
    return <PageFailure locale={locale} error={facilities.error} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(locale, "facilities.title")}
        description={t(locale, "facilities.description", { name: organization.legalNameEn })}
        newButton={{ href: "/facilities/new", label: t(locale, "facilities.add") }}
      />
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        rowIds={facilities.data.map((facility) => facility.id)}
        viewHref="/facilities/{id}"
        editHref="/facilities/{id}"
        columns={[t(locale, "common.name"), t(locale, "common.type"), t(locale, "common.status")]}
        empty={t(locale, "facilities.empty")}
        rows={facilities.data.map((facility) => [
          <BilingualName key={facility.id} en={facility.nameEn} am={facility.nameAm} locale={locale} />,
          titleCase(facility.type),
          <StatusBadge key={`${facility.id}-s`} status={facility.status} />,
        ])}
      />
    </div>
  );
}
