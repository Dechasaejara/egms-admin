import { createLicenseApplicationAction } from "@/lib/actions/licenses";
import {
  listLicenseApplications,
  listLicenseTypes,
  listLicenses,
} from "@/lib/api/licenses";
import { SelectWorkingOrg } from "@/components/ui/SelectWorkingOrg";
import { requireOrganizationPage } from "@/lib/dal";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { geoLabel } from "@/components/ui/Bilingual";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function LicensesPage() {
  const locale = await getLocale();
  const scoped = await requireOrganizationPage();
  if (!scoped.ok) return <SelectWorkingOrg locale={locale} />;
  const { organization } = scoped;
  const [types, applications, licenses] = await Promise.all([
    query((token) => listLicenseTypes(token)),
    query((token) => listLicenseApplications(token, organization.id)),
    query((token) => listLicenses(token, organization.id)),
  ]);
  if (!applications.ok) {
    return <PageFailure locale={locale} error={applications.error} />;
  }
  if (!licenses.ok) {
    return <PageFailure locale={locale} error={licenses.error} />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={t(locale, "licenses.title")}
        description={t(locale, "licenses.description", { name: organization.legalNameEn })}
      />
      <MutationForm
        action={createLicenseApplicationAction}
        locale={locale}
        className="card flex flex-col gap-3 p-5 sm:flex-row sm:flex-wrap sm:items-end"
      >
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
                        { nameEn: type.nameEn ?? type.name ?? type.code ?? value, nameAm: type.nameAm },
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
      <div>
        <h2 className="mb-3 font-semibold">{t(locale, "licenses.applications")}</h2>
        <DataGrid
          locale={locale}
          features={{ filters: true }}
          rowIds={applications.data.map((item) => item.id)}
          viewHref="/licenses/applications/{id}"
          editHref="/licenses/applications/{id}"
          columns={[t(locale, "common.application"), t(locale, "common.type"), t(locale, "common.status")]}
          empty={t(locale, "licenses.emptyApps")}
          rows={applications.data.map((item) => [
            <span key={item.id} className="font-mono font-medium">
              {item.id.slice(0, 8)}
            </span>,
            item.licenseType ?? "—",
            <StatusBadge key={`${item.id}-s`} status={item.status} />,
          ])}
        />
      </div>
      <div>
        <h2 className="mb-3 font-semibold">{t(locale, "licenses.issued")}</h2>
        <DataGrid
          locale={locale}
          features={{ filters: true }}
          rowIds={licenses.data.map((item) => item.id)}
          viewHref="/licenses/{id}"
          editHref="/licenses/{id}"
          columns={[t(locale, "common.license"), t(locale, "common.number"), t(locale, "common.status")]}
          empty={t(locale, "licenses.emptyIssued")}
          rows={licenses.data.map((item) => [
            <span key={item.id} className="font-mono font-medium">
              {item.licenseNumber ?? item.id.slice(0, 8)}
            </span>,
            item.licenseNumber ?? "—",
            <StatusBadge key={`${item.id}-s`} status={item.status} />,
          ])}
        />
      </div>
    </div>
  );
}
