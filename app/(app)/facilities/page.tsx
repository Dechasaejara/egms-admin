import { listOrganizations } from "@/lib/api/organizations";
import { getRegions } from "@/lib/api/reference";
import { listAllFacilities } from "@/lib/platform-lists";
import { CreateFacilityForm } from "@/components/forms/CreateFacilityForm";
import { EditFacilityForm } from "@/components/forms/EditFacilityForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BilingualName } from "@/components/ui/Bilingual";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryPublic } from "@/lib/query";

export default async function FacilitiesPage() {
  const locale = await getLocale();
  const [facilities, organizations, regions] = await Promise.all([
    query((token) => listAllFacilities(token)),
    query((token) => listOrganizations(token)),
    queryPublic(() => getRegions()),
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
      />
      <div className="detail-list-shell">
        <DataGrid
          locale={locale}
          features={{ filters: true }}
          exportFilename="egms-facilities"
          create={
            regions.ok
              ? {
                  label: t(locale, "facilities.add"),
                  title: t(locale, "facilities.add"),
                  description: t(locale, "facilities.platformDescription"),
                  form: (
                    <CreateFacilityForm
                      locale={locale}
                      organizations={organizations}
                      regions={regions.data}
                      modal
                    />
                  ),
                }
              : undefined
          }
          edit={{
            title: t(locale, "facilities.editTitle"),
            description: t(locale, "facilities.editBody"),
            forms: Object.fromEntries(
              facilities.data.map((facility) => [
                facility.id,
                <EditFacilityForm
                  key={facility.id}
                  locale={locale}
                  organizations={organizations}
                  facility={facility}
                  modal
                />,
              ]),
            ),
          }}
          rowIds={facilities.data.map((facility) => facility.id)}
          viewHref="/facilities/{id}"
          searchValues={facilities.data.map((facility) => {
            const org = orgById.get(facility.organizationId);
            return [
              facility.nameEn,
              facility.nameAm,
              facility.type,
              facility.status,
              facility.addressLine1,
              org?.legalNameEn,
              org?.legalNameAm,
              org?.tin,
            ]
              .filter(Boolean)
              .join(" ");
          })}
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
      </div>
    </>
  );
}
