import { redirect } from "next/navigation";
import { FactoryMonitorTabContent } from "@/components/devices/FactoryMonitorTabContent";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { PageListShell } from "@/components/ui/PageListShell";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, SectionFailure } from "@/components/ui/QueryState";
import {
  canReadDeviceMonitor,
  needsOrganizationScopePicker,
} from "@/lib/auth/permissions";
import {
  parseDeviceMonitorListPresence,
  parseDeviceMonitorListType,
} from "@/lib/device-monitor-list";
import { t } from "@/lib/i18n";
import {
  organizationScopeParam,
  resolveOrganizationScope,
} from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function DevicesPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    organizationId?: string;
    page?: string;
    pageSize?: string;
    facilityId?: string;
    type?: string;
    presence?: string;
  }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;

  const legacyTab = params.tab?.trim().toLowerCase();
  if (legacyTab === "officers") redirect("/officer-devices");
  if (legacyTab === "edge") {
    const org = params.organizationId?.trim();
    redirect(org ? `/edge?organizationId=${encodeURIComponent(org)}` : "/edge");
  }

  if (!canReadDeviceMonitor(user)) return <ForbiddenState locale={locale} />;

  const showOrganizationFilter = needsOrganizationScopePicker(user);
  const organizationId = await resolveOrganizationScope(
    showOrganizationFilter ? params.organizationId : undefined,
  );
  const organizationParam = showOrganizationFilter
    ? await organizationScopeParam(params.organizationId)
    : undefined;
  const facilityId = params.facilityId?.trim() || undefined;
  const type = parseDeviceMonitorListType(params.type);
  const presence = parseDeviceMonitorListPresence(params.presence);

  const organizations = showOrganizationFilter
    ? await query((token) => listOrganizationsForScopePicker(token))
    : null;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.devicesTitle")}
        description={t(locale, "ops.devicesBody")}
        actions={
          showOrganizationFilter && organizations ? (
            organizations.ok ? (
              <OrganizationScopeFilter
                locale={locale}
                organizations={organizations.data}
                value={organizationParam ?? organizationId ?? "all"}
                includeAll
                alsoClear={["page", "facilityId", "type", "presence"]}
              />
            ) : (
              <SectionFailure locale={locale} error={organizations.error} />
            )
          ) : undefined
        }
      />
      <PageListShell>
        <FactoryMonitorTabContent
          locale={locale}
          user={user}
          organizationId={organizationId ?? undefined}
          paginationParams={params}
          facilityId={facilityId}
          type={type}
          presence={presence}
        />
      </PageListShell>
    </>
  );
}
