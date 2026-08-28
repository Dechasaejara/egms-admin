import { listStamps } from "@/lib/api/stamps";
import { listFacilities } from "@/lib/api/facilities";
import { SelectWorkingOrg } from "@/components/ui/SelectWorkingOrg";
import { requireOrganizationPage } from "@/lib/dal";
import { StampOpsPanel } from "@/components/forms/StampOpsPanel";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { canManageStamps } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function ProductionPage() {
  const locale = await getLocale();
  const scoped = await requireOrganizationPage();
  if (!scoped.ok) return <SelectWorkingOrg locale={locale} />;
  const { organization, session } = scoped;
  const [delivered, affixed, facilities] = await Promise.all([
    query((token) => listStamps(token, organization.id, { status: "DELIVERED" })),
    query((token) => listStamps(token, organization.id, { status: "AFFIXED" })),
    query((token) => listFacilities(token, organization.id)),
  ]);
  if (!delivered.ok) {
    return <PageFailure locale={locale} error={delivered.error} />;
  }
  if (!affixed.ok) {
    return <PageFailure locale={locale} error={affixed.error} />;
  }
  const stamps = [...delivered.data, ...affixed.data];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(locale, "production.title")}
        description={t(locale, "production.description", { name: organization.legalNameEn })}
      />
      {stamps.length ? (
        <StampOpsPanel
          locale={locale}
          stamps={stamps}
          facilities={facilities.ok ? facilities.data : []}
          allowedKinds={["affix", "activate"]}
          canManage={canManageStamps(session.user)}
        />
      ) : (
        <p className="card card-ledger px-4 py-10 text-center text-sm text-ink-soft">
          {t(locale, "production.empty")}
        </p>
      )}
    </div>
  );
}
