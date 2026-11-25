import Link from "next/link";
import { OfficerDevicesTabContent } from "@/components/devices/OfficerDevicesTabContent";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState } from "@/components/ui/QueryState";
import { canReadOfficerDevices } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

export default async function OfficerDevicesPage() {
  const { locale, session } = await loadPageBootstrap();
  const { user } = session;
  if (!canReadOfficerDevices(user)) return <ForbiddenState locale={locale} />;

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
        <OfficerDevicesTabContent locale={locale} user={user} />
      </PageListShell>
    </>
  );
}
