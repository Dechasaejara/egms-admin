import Link from "next/link";
import { OfficerDevicesTabContent } from "@/components/devices/OfficerDevicesTabContent";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState } from "@/components/ui/QueryState";
import { canReadOfficerDevices } from "@/lib/auth/permissions";
import { parseOfficerDeviceTrustStatus } from "@/lib/officer-devices-list";
import { t } from "@/lib/i18n";
import { parseListPagination } from "@/lib/list-pagination";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

export default async function OfficerDevicesPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    officerId?: string;
    trustStatus?: string;
  }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  if (!canReadOfficerDevices(user)) return <ForbiddenState locale={locale} />;

  const pagination = parseListPagination(params);
  const officerId = params.officerId?.trim() || undefined;
  const trustStatus = parseOfficerDeviceTrustStatus(params.trustStatus);

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "officerDevices.listTitle")}
        description={t(locale, "officerDevices.listBody")}
      />
      <PageListShell>
        <p className="list-page-note">
          {t(locale, "officerDevices.factorySeparateHint")}{" "}
          <Link href="/devices" className="ui-link">
            {t(locale, "nav.factoryMonitor")}
          </Link>
        </p>
        <OfficerDevicesTabContent
          locale={locale}
          user={user}
          pagination={pagination}
          officerId={officerId}
          trustStatus={trustStatus}
        />
      </PageListShell>
    </>
  );
}
