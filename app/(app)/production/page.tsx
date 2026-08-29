import { listAllFacilities, listAllStamps } from "@/lib/platform-lists";
import { StampOpsPanel } from "@/components/forms/StampOpsPanel";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { canManageStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function ProductionPage() {
  const locale = await getLocale();
  const { user } = await requireSession();
  const [delivered, affixed, facilities] = await Promise.all([
    query((token) => listAllStamps(token, { status: "DELIVERED" })),
    query((token) => listAllStamps(token, { status: "AFFIXED" })),
    query((token) => listAllFacilities(token)),
  ]);
  if (!delivered.ok) {
    return <PageFailure locale={locale} error={delivered.error} />;
  }
  if (!affixed.ok) {
    return <PageFailure locale={locale} error={affixed.error} />;
  }
  const stamps = [...delivered.data, ...affixed.data];

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "production.title")}
        description={t(locale, "production.platformDescription")}
      />
      {stamps.length ? (
        <StampOpsPanel
          locale={locale}
          stamps={stamps}
          facilities={facilities.ok ? facilities.data : []}
          allowedKinds={["affix", "activate"]}
          canManage={canManageStamps(user)}
        />
      ) : (
        <p className="card card-ledger px-4 py-10 text-center text-sm text-ink-soft">
          {t(locale, "production.empty")}
        </p>
      )}
    </>
  );
}
