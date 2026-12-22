import "server-only";

import { Suspense } from "react";
import Link from "next/link";
import type {
  AuthUser,
  EdgeDevice,
  EdgeGateway,
  Facility,
  Organization,
} from "@/lib/api/types";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listAllFacilities } from "@/lib/platform-lists";
import {
  canManageFactoryDevice,
  canReadFactoryDevice,
  canRegisterFactoryDevice,
  needsOrganizationScopePicker,
} from "@/lib/auth/permissions";
import {
  listEdgeDevicesForFeature,
  listEdgeGatewaysForFeature,
  listEdgeGatewaysLookupForFeature,
} from "@/features/edge/api";
import { PageListTabNav } from "@/components/ui/PageListTabNav";
import { EdgePagedGrid } from "@/features/edge/components/EdgePagedGrid";
import { ProvisionGatewayForm } from "@/features/edge/forms/ProvisionGatewayForm";
import { RegisterEdgeDeviceForm } from "@/features/edge/forms/RegisterEdgeDeviceForm";
import {
  edgeDeviceHref,
  edgeGatewayHref,
  edgeListHref,
  parseEdgeListUrlQuery,
  type EdgeListTabValue,
  type EdgeListUrlQuery,
} from "@/features/edge/schemas";
import { BilingualName } from "@/components/ui/Bilingual";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListPagePanel, PageListShell } from "@/components/ui/PageListShell";
import { PageListTabPanel } from "@/components/ui/TabRail";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";


function EdgeListTabNav({
  locale,
  tab,
  organizationId,
}: {
  locale: Locale;
  tab: EdgeListTabValue;
  organizationId?: string;
}) {
  return (
    <PageListTabNav
      activeId={tab}
      ariaLabel={t(locale, "ops.edgeTitle")}
      tabs={[
        {
          id: "gateways",
          label: t(locale, "ops.gateways"),
          href: edgeListHref({ organizationId, tab: "gateways" }),
          panelId: "edge-panel-gateways",
        },
        {
          id: "devices",
          label: t(locale, "ops.fleetDevices"),
          href: edgeListHref({ organizationId, tab: "devices" }),
          panelId: "edge-panel-devices",
        },
      ]}
    />
  );
}

type EdgeListModel = {
  listQuery: EdgeListUrlQuery;
  organizationId?: string;
  showOrganizationFilter: boolean;
  organizations: QueryResult<Organization[]> | null;
  facilities: QueryResult<Facility[]> | null;
  gateways: EdgeGateway[];
  devices: EdgeDevice[];
  gatewayLookup: EdgeGateway[];
  totalItems: number;
  canProvisionGateway: boolean;
  canRegisterDevice: boolean;
};

async function loadEdgeListModel(
  actor: AuthUser,
  urlQuery: EdgeListUrlQuery,
): Promise<FeatureResult<EdgeListModel>> {
  if (!canReadFactoryDevice(actor)) return { kind: "forbidden" };

  const showOrganizationFilter = needsOrganizationScopePicker(actor);
  const organizationId = await resolveOrganizationScope(
    showOrganizationFilter ? urlQuery.organizationId : undefined,
  );
  const canProvisionGateway = canManageFactoryDevice(actor);
  const canRegisterDevice = canRegisterFactoryDevice(actor);

  const organizations = showOrganizationFilter
    ? await query((token) => listOrganizationsForScopePicker(token))
    : null;

  if (!organizationId) {
    return {
      kind: "ok",
      data: {
        listQuery: { ...urlQuery, organizationId: undefined },
        organizationId: undefined,
        showOrganizationFilter,
        organizations,
        facilities: null,
        gateways: [],
        devices: [],
        gatewayLookup: [],
        totalItems: 0,
        canProvisionGateway,
        canRegisterDevice,
      },
    };
  }

  const needsFacilities =
    (urlQuery.tab === "gateways" && canProvisionGateway) ||
    (urlQuery.tab === "devices" && canRegisterDevice);

  const facilitiesPromise = needsFacilities
    ? query((token) => listAllFacilities(token, { organizationId }))
    : Promise.resolve(null);
  const gatewayLookupPromise =
    urlQuery.tab === "devices" && canRegisterDevice
      ? query((token) => listEdgeGatewaysLookupForFeature(token, organizationId))
      : Promise.resolve(null);

  if (urlQuery.tab === "devices") {
    const [facilities, devicesPage, gatewayLookup] = await Promise.all([
      facilitiesPromise,
      query((token) =>
        listEdgeDevicesForFeature(token, {
          organizationId,
          page: urlQuery.page,
          pageSize: urlQuery.pageSize,
        }),
      ),
      gatewayLookupPromise,
    ]);
    if (!devicesPage.ok) return { kind: "error", error: devicesPage.error };
    const serverPagination = toServerPagination(
      devicesPage.data.pageInfo,
      urlQuery.pageSize,
      urlQuery.page,
    );
    return {
      kind: "ok",
      data: {
        listQuery: {
          ...urlQuery,
          organizationId,
          page: serverPagination.page,
          pageSize: serverPagination.pageSize,
        },
        organizationId,
        showOrganizationFilter,
        organizations,
        facilities,
        gateways: [],
        devices: devicesPage.data.data,
        gatewayLookup: gatewayLookup?.ok ? gatewayLookup.data : [],
        totalItems: serverPagination.totalItems,
        canProvisionGateway,
        canRegisterDevice,
      },
    };
  }

  const [facilities, gatewaysPage] = await Promise.all([
    facilitiesPromise,
    query((token) =>
      listEdgeGatewaysForFeature(token, {
        organizationId,
        page: urlQuery.page,
        pageSize: urlQuery.pageSize,
      }),
    ),
  ]);
  if (!gatewaysPage.ok) return { kind: "error", error: gatewaysPage.error };
  const serverPagination = toServerPagination(
    gatewaysPage.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );
  return {
    kind: "ok",
    data: {
      listQuery: {
        ...urlQuery,
        organizationId,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
      organizationId,
      showOrganizationFilter,
      organizations,
      facilities,
      gateways: gatewaysPage.data.data,
      devices: [],
      gatewayLookup: [],
      totalItems: serverPagination.totalItems,
      canProvisionGateway,
      canRegisterDevice,
    },
  };
}

export async function EdgeListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const urlQuery = parseEdgeListUrlQuery(params);
  const model = await loadEdgeListModel(actor, urlQuery);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const {
    listQuery,
    organizationId,
    showOrganizationFilter,
    organizations,
    facilities,
    gateways,
    devices,
    gatewayLookup,
    totalItems,
    canProvisionGateway,
    canRegisterDevice,
  } = model.data;

  const facilityOptions = (facilities?.ok ? facilities.data : []).filter(
    (facility) => !organizationId || facility.organizationId === organizationId,
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.edgeTitle")}
        description={t(locale, "ops.edgeBody")}
        meta={
          organizationId ? (
            <span>{t(locale, "grid.recordCount", { count: totalItems })}</span>
          ) : undefined
        }
        actions={
          showOrganizationFilter && organizations ? (
            organizations.ok ? (
              <OrganizationScopeFilter
                locale={locale}
                organizations={organizations.data}
                value={organizationId}
              />
            ) : (
              <SectionFailure locale={locale} error={organizations.error} />
            )
          ) : undefined
        }
      />
      <PageListShell>
        <p className="list-page-note">
          {t(locale, "ops.edgePrintersHint")}{" "}
          <Link href="/devices" className="ui-link">
            {t(locale, "nav.factoryMonitor")}
          </Link>
        </p>
        <p className="mb-4 max-w-3xl text-sm leading-relaxed text-ink-soft">
          {t(locale, "ops.edgeNoOfflinePull")}
        </p>
        {!organizationId ? (
          <p className="mb-4 text-sm text-muted">{t(locale, "ops.selectOrg")}</p>
        ) : (
          <ListPagePanel
            toolbar={
              <EdgeListTabNav
                locale={locale}
                tab={listQuery.tab}
                organizationId={organizationId}
              />
            }
          >
            {facilities && !facilities.ok ? (
              <SectionFailure locale={locale} error={facilities.error} />
            ) : null}
            <PageListTabPanel
              panelId={
                listQuery.tab === "devices"
                  ? "edge-panel-devices"
                  : "edge-panel-gateways"
              }
              tabId={listQuery.tab}
            >
              <Suspense fallback={<RouteSkeleton />}>
                {listQuery.tab === "devices" ? (
                  <EdgePagedGrid
                    locale={locale}
                    page={listQuery.page}
                    pageSize={listQuery.pageSize}
                    totalItems={totalItems}
                    exportFilename="egms-edge-devices"
                    viewHref={
                      organizationId
                        ? `/edge/devices/{id}?organizationId=${organizationId}`
                        : "/edge/devices/{id}"
                    }
                    mobilePrimaryColumnId="column-0"
                    create={
                      canRegisterDevice
                        ? {
                            label: t(locale, "ops.registerDevice"),
                            title: t(locale, "ops.registerDevice"),
                            description: t(locale, "ops.edgeRegisterDeviceHint"),
                            form: (
                              <RegisterEdgeDeviceForm
                                locale={locale}
                                organizationId={organizationId}
                                facilities={facilityOptions}
                                gateways={gatewayLookup}
                              />
                            ),
                          }
                        : undefined
                    }
                    rowIds={devices.map((item) => item.id)}
                    columns={[
                      t(locale, "ops.deviceCode"),
                      t(locale, "ops.deviceType"),
                      t(locale, "common.status"),
                      t(locale, "ops.lastSeen"),
                    ]}
                    empty={t(locale, "ops.emptyDevices")}
                    rows={devices.map((item) => [
                      <Link
                        key={`${item.id}-c`}
                        href={edgeDeviceHref(item.id, organizationId)}
                        className="ui-link font-mono"
                      >
                        {item.deviceCode ?? item.id.slice(0, 8)}
                      </Link>,
                      item.type ?? "—",
                      <StatusBadge
                        key={`${item.id}-s`}
                        status={item.status}
                        locale={locale}
                      />,
                      formatDate(item.lastSeenAt, locale),
                    ])}
                  />
                ) : (
                  <EdgePagedGrid
                    locale={locale}
                    page={listQuery.page}
                    pageSize={listQuery.pageSize}
                    totalItems={totalItems}
                    exportFilename="egms-edge-gateways"
                    viewHref={
                      organizationId
                        ? `/edge/gateways/{id}?organizationId=${organizationId}`
                        : "/edge/gateways/{id}"
                    }
                    mobilePrimaryColumnId="column-0"
                    create={
                      canProvisionGateway
                        ? {
                            label: t(locale, "ops.provisionGateway"),
                            title: t(locale, "ops.provisionGateway"),
                            description: t(locale, "ops.edgeBody"),
                            form: (
                              <ProvisionGatewayForm
                                locale={locale}
                                organizationId={organizationId}
                                facilities={facilityOptions}
                              />
                            ),
                          }
                        : undefined
                    }
                    rowIds={gateways.map((item) => item.id)}
                    columns={[
                      t(locale, "ops.gatewayCode"),
                      t(locale, "common.facility"),
                      t(locale, "common.status"),
                      t(locale, "ops.lastSeen"),
                    ]}
                    empty={t(locale, "ops.emptyGateways")}
                    rows={gateways.map((item) => {
                      const facility = facilityOptions.find(
                        (row) => row.id === item.facilityId,
                      );
                      return [
                        <Link
                          key={`${item.id}-c`}
                          href={edgeGatewayHref(item.id, organizationId)}
                          className="ui-link font-mono"
                        >
                          {item.gatewayCode ?? item.id.slice(0, 8)}
                        </Link>,
                        facility ? (
                          <Link
                            key={`${item.id}-f`}
                            href={`/facilities/${facility.id}`}
                            className="ui-link"
                          >
                            <BilingualName
                              en={facility.nameEn}
                              am={facility.nameAm}
                              locale={locale}
                            />
                          </Link>
                        ) : (
                          "—"
                        ),
                        <StatusBadge
                          key={`${item.id}-s`}
                          status={item.status}
                          locale={locale}
                        />,
                        formatDate(item.lastSeenAt, locale),
                      ];
                    })}
                  />
                )}
              </Suspense>
            </PageListTabPanel>
          </ListPagePanel>
        )}
      </PageListShell>
    </>
  );
}
