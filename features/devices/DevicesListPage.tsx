import "server-only";

import { redirect } from "next/navigation";
import { Suspense } from "react";
import type { AuthUser, Organization } from "@/lib/api/types";
import {
  canReadDeviceMonitor,
  canRegisterFactoryDevice,
  needsOrganizationScopePicker,
} from "@/lib/auth/permissions";
import {
  listDeviceMonitorFacilitiesForFeature,
  listDeviceMonitorForFeature,
  listOrganizationsForScopePicker,
} from "@/features/devices/api";
import {
  DevicesListGrid,
  type DevicesListGridModel,
} from "@/features/devices/DevicesListGrid";
import {
  parseDevicesListUrlQuery,
  type DevicesListUrlQuery,
} from "@/features/devices/list-query";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import {
  organizationScopeParam,
  resolveOrganizationScope,
} from "@/lib/organization-scope.server";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";

type DevicesListPageModel = DevicesListGridModel & {
  showOrganizationFilter: boolean;
  organizationParam?: string;
  organizations: QueryResult<Organization[]> | null;
};

async function loadDevicesListModel(
  actor: AuthUser,
  urlQuery: DevicesListUrlQuery,
): Promise<FeatureResult<DevicesListPageModel>> {
  if (!canReadDeviceMonitor(actor)) return { kind: "forbidden" };

  const showOrganizationFilter = needsOrganizationScopePicker(actor);
  const organizationId = await resolveOrganizationScope(
    showOrganizationFilter ? urlQuery.organizationId : undefined,
  );
  const organizationParam = showOrganizationFilter
    ? await organizationScopeParam(urlQuery.organizationId)
    : undefined;

  const [facilities, monitor, organizations] = await Promise.all([
    query((token) =>
      listDeviceMonitorFacilitiesForFeature(token, organizationId ?? undefined),
    ),
    query((token) =>
      listDeviceMonitorForFeature(token, {
        organizationId: organizationId ?? undefined,
        facilityId: urlQuery.facilityId,
        type: urlQuery.type,
        presence: urlQuery.presence,
        page: urlQuery.page,
        pageSize: urlQuery.pageSize,
      }),
    ),
    showOrganizationFilter
      ? query((token) => listOrganizationsForScopePicker(token))
      : Promise.resolve(null),
  ]);

  if (!monitor.ok) return { kind: "error", error: monitor.error };

  const routeMissing = monitor.data.routeMissing === true;
  const serverPagination = routeMissing
    ? undefined
    : toServerPagination(
        monitor.data.pageInfo,
        urlQuery.pageSize,
        urlQuery.page,
      );

  return {
    kind: "ok",
    data: {
      rows: monitor.data.data,
      routeMissing,
      canManage: canRegisterFactoryDevice(actor),
      facilities,
      listQuery: urlQuery,
      serverPagination,
      showOrganizationFilter,
      organizationParam,
      organizations,
    },
  };
}

export async function DevicesListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const urlQuery = parseDevicesListUrlQuery(params);
  const legacyTab = urlQuery.tab?.toLowerCase();
  if (legacyTab === "officers") redirect("/officer-devices");
  if (legacyTab === "edge") {
    const org = urlQuery.organizationId;
    redirect(org ? `/edge?organizationId=${encodeURIComponent(org)}` : "/edge");
  }

  const model = await loadDevicesListModel(actor, urlQuery);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const organizationId = await resolveOrganizationScope(
    model.data.showOrganizationFilter ? urlQuery.organizationId : undefined,
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.devicesTitle")}
        description={t(locale, "ops.devicesBody")}
        actions={
          model.data.showOrganizationFilter && model.data.organizations ? (
            model.data.organizations.ok ? (
              <OrganizationScopeFilter
                locale={locale}
                organizations={model.data.organizations.data}
                value={
                  model.data.organizationParam ?? organizationId ?? "all"
                }
                includeAll
                alsoClear={["page", "facilityId", "type", "presence"]}
              />
            ) : (
              <SectionFailure
                locale={locale}
                error={model.data.organizations.error}
              />
            )
          ) : undefined
        }
      />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <DevicesListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
