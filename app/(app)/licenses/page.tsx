import { createLicenseApplicationAction } from "@/lib/actions/licenses";
import { listLicenseTypes } from "@/lib/api/licenses";
import { listOrganizations } from "@/lib/api/organizations";
import {
  listAllLicenseApplications,
  listAllLicenses,
} from "@/lib/platform-lists";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSection } from "@/components/ui/PageSection";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BilingualName, geoLabel } from "@/components/ui/Bilingual";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function LicensesPage() {
  const locale = await getLocale();
  const [types, applications, licenses, organizations] = await Promise.all([
    query((token) => listLicenseTypes(token)),
    query((token) => listAllLicenseApplications(token)),
    query((token) => listAllLicenses(token)),
    query((token) => listOrganizations(token)),
  ]);
  if (!applications.ok) {
    return <PageFailure locale={locale} error={applications.error} />;
  }
  if (!licenses.ok) {
    return <PageFailure locale={locale} error={licenses.error} />;
  }
  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "licenses.title")}
        description={t(locale, "licenses.platformDescription")}
      />
      <MutationForm
        action={createLicenseApplicationAction}
        locale={locale}
        className="card flex flex-col gap-3 p-5 sm:flex-row sm:flex-wrap sm:items-end"
      >
        <label className="min-w-0 flex-1 sm:min-w-[16rem]">
          <span className="label">{t(locale, "common.organization")}</span>
          <select className="field" name="organizationId" required>
            <option value="">{t(locale, "common.selectOrganization")}</option>
            {organizations.ok
              ? organizations.data.map((org) => (
                  <option key={org.id} value={org.id}>
                    {geoLabel(
                      { nameEn: org.legalNameEn, nameAm: org.legalNameAm },
                      locale,
                    )}
                  </option>
                ))
              : null}
          </select>
        </label>
        <label className="min-w-0 flex-1 sm:min-w-[16rem]">
          <span className="label">{t(locale, "licenses.licenseType")}</span>
          <select className="field" name="licenseType" required>
            <option value="">{t(locale, "common.selectType")}</option>
            {types.ok
              ? types.data.map((type) => {
                  const value = type.code ?? type.id ?? type.nameEn ?? "";
                  return (
                    <option key={value} value={value}>
                      {geoLabel(
                        {
                          nameEn: type.nameEn ?? type.name ?? type.code ?? value,
                          nameAm: type.nameAm,
                        },
                        locale,
                      )}
                    </option>
                  );
                })
              : null}
          </select>
        </label>
        <SubmitButton locale={locale}>
          {t(locale, "licenses.newApplication")}
        </SubmitButton>
        {types.ok ? null : (
          <SectionFailure locale={locale} error={types.error} />
        )}
      </MutationForm>
      <PageSection title={t(locale, "licenses.applications")}>
        <DataGrid
          locale={locale}
          features={{ filters: true }}
          rowIds={applications.data.map((item) => item.id)}
          viewHref="/licenses/applications/{id}"
          editHref="/licenses/applications/{id}"
          columns={[
            t(locale, "common.application"),
            t(locale, "common.organization"),
            t(locale, "common.type"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "licenses.emptyApps")}
          rows={applications.data.map((item) => {
            const org = orgById.get(item.organizationId);
            return [
              <span key={item.id} className="font-mono font-medium">
                {item.id.slice(0, 8)}
              </span>,
              <BilingualName
                key={`${item.id}-o`}
                en={org?.legalNameEn ?? item.organizationId}
                am={org?.legalNameAm}
                locale={locale}
              />,
              item.licenseType ?? "—",
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
            ];
          })}
        />
      </PageSection>
      <PageSection title={t(locale, "licenses.issued")}>
        <DataGrid
          locale={locale}
          features={{ filters: true }}
          rowIds={licenses.data.map((item) => item.id)}
          viewHref="/licenses/{id}"
          editHref="/licenses/{id}"
          columns={[
            t(locale, "common.license"),
            t(locale, "common.organization"),
            t(locale, "common.number"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "licenses.emptyIssued")}
          rows={licenses.data.map((item) => {
            const org = orgById.get(item.organizationId);
            return [
              <span key={item.id} className="font-mono font-medium">
                {item.licenseNumber ?? item.id.slice(0, 8)}
              </span>,
              <BilingualName
                key={`${item.id}-o`}
                en={org?.legalNameEn ?? item.organizationId}
                am={org?.legalNameAm}
                locale={locale}
              />,
              item.licenseNumber ?? "—",
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
            ];
          })}
        />
      </PageSection>
    </>
  );
}
