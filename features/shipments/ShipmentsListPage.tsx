import "server-only";

import type {
  AuthUser,
  Facility,
  Organization,
  Shipment,
  TraceEntity,
} from "@/lib/api/types";
import { listFacilities } from "@/lib/api/facilities";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import {
  canCreateTrace,
  canReadTrace,
  canUpdateTrace,
} from "@/lib/auth/permissions";
import {
  listShipmentsForFeature,
  listTraceEntitiesForFeature,
} from "@/features/shipments/api";
import {
  CreateShipmentForm,
  CreateTraceEntityForm,
  PackEntityForms,
  ShipmentLoadForms,
} from "@/features/shipments/components/ShipmentForms";
import { parseShipmentsListUrlQuery } from "@/features/shipments/list-query";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { ListSection, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { toServerPagination } from "@/lib/list-pagination";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";

type ShipmentsListModel = {
  organizationId?: string;
  organizations: QueryResult<Organization[]>;
  facilities: Facility[];
  entities: TraceEntity[];
  shipments: Shipment[];
  canCreate: boolean;
  canUpdate: boolean;
  listUnavailable: boolean;
  entityPagination?: ReturnType<typeof toServerPagination>;
  shipmentPagination?: ReturnType<typeof toServerPagination>;
  pageSize: number;
};

async function loadShipmentsListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<ShipmentsListModel>> {
  if (!canReadTrace(actor)) return { kind: "forbidden" };

  const urlQuery = parseShipmentsListUrlQuery(params);
  const organizationId = await resolveOrganizationScope(urlQuery.organizationId);
  const [organizations, facilities, entities, shipments] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    organizationId
      ? query((token) => listFacilities(token, organizationId))
      : Promise.resolve(null),
    organizationId
      ? query((token) =>
          listTraceEntitiesForFeature(token, organizationId, {
            page: urlQuery.page,
            pageSize: urlQuery.pageSize,
          }),
        )
      : Promise.resolve(null),
    organizationId
      ? query((token) =>
          listShipmentsForFeature(token, organizationId, {
            page: urlQuery.page,
            pageSize: urlQuery.pageSize,
          }),
        )
      : Promise.resolve(null),
  ]);
  if (entities && !entities.ok) return { kind: "error", error: entities.error };
  if (shipments && !shipments.ok) {
    return { kind: "error", error: shipments.error };
  }

  return {
    kind: "ok",
    data: {
      organizationId: organizationId ?? undefined,
      organizations,
      facilities: facilities?.ok ? facilities.data : [],
      entities: entities?.ok ? entities.data.data : [],
      shipments: shipments?.ok ? shipments.data.data : [],
      canCreate: Boolean(organizationId) && canCreateTrace(actor),
      canUpdate: Boolean(organizationId) && canUpdateTrace(actor),
      listUnavailable:
        Boolean(organizationId) &&
        ((entities?.ok === true && entities.data.listUnavailable === true) ||
          (shipments?.ok === true && shipments.data.listUnavailable === true)),
      entityPagination: entities?.ok
        ? toServerPagination(
            entities.data.pageInfo,
            urlQuery.pageSize,
            urlQuery.page,
          )
        : undefined,
      shipmentPagination: shipments?.ok
        ? toServerPagination(
            shipments.data.pageInfo,
            urlQuery.pageSize,
            urlQuery.page,
          )
        : undefined,
      pageSize: urlQuery.pageSize,
    },
  };
}

export async function ShipmentsListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadShipmentsListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const {
    organizationId,
    organizations,
    facilities,
    entities,
    shipments,
    canCreate,
    canUpdate,
    listUnavailable,
    entityPagination,
    shipmentPagination,
    pageSize,
  } = model.data;
  const facilityName = (id?: string | null) =>
    facilities.find((facility) => facility.id === id)?.nameEn ?? "—";

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.shipmentsTitle")}
        description={t(locale, "ops.shipmentsBody")}
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationId ?? ""}
              alsoClear={["page"]}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        {!organizationId ? (
          <p className="ui-section-desc">{t(locale, "ops.selectOrg")}</p>
        ) : null}
        {listUnavailable ? (
          <p className="ui-section-desc mb-4 max-w-3xl">
            {t(locale, "ops.traceListUnavailable")}
          </p>
        ) : null}
        <ListSection title={t(locale, "ops.packs")}>
          <DataGrid
            locale={locale}
            features={SERVER_LIST_GRID_FEATURES}
            serverPagination={entityPagination}
            initialPageSize={pageSize}
            viewHref={
              organizationId
                ? `/shipments/entities/{id}?organizationId=${organizationId}`
                : undefined
            }
            exportFilename="egms-packs"
            create={
              canCreate && organizationId
                ? {
                    label: t(locale, "ops.createEntity"),
                    title: t(locale, "ops.createEntity"),
                    description: t(locale, "ops.shipmentsBody"),
                    form: (
                      <CreateTraceEntityForm
                        locale={locale}
                        organizationId={organizationId}
                        facilities={facilities}
                      />
                    ),
                  }
                : undefined
            }
            edit={
              canUpdate && organizationId
                ? {
                    title: t(locale, "ops.pack"),
                    forms: Object.fromEntries(
                      entities.map((item) => [
                        item.id,
                        <PackEntityForms
                          key={item.id}
                          locale={locale}
                          organizationId={organizationId}
                          entityId={item.id}
                        />,
                      ]),
                    ),
                  }
                : undefined
            }
            rowIds={entities.map((item) => item.id)}
            searchValues={entities.map((item) =>
              [item.externalIdentifier, item.entityType, item.status]
                .filter(Boolean)
                .join(" "),
            )}
            columns={[
              t(locale, "ops.externalId"),
              t(locale, "ops.entityType"),
              t(locale, "common.facility"),
              t(locale, "common.status"),
            ]}
            empty={t(locale, "ops.emptyPacks")}
            rows={entities.map((item) => [
              <span key={`${item.id}-e`} className="font-mono">
                {item.externalIdentifier ?? item.id.slice(0, 8)}
              </span>,
              item.entityType ?? "—",
              facilityName(item.facilityId),
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
            ])}
          />
        </ListSection>
        <ListSection title={t(locale, "nav.shipments")}>
          <DataGrid
            locale={locale}
            features={SERVER_LIST_GRID_FEATURES}
            serverPagination={shipmentPagination}
            initialPageSize={pageSize}
            viewHref={
              organizationId
                ? `/shipments/loads/{id}?organizationId=${organizationId}`
                : undefined
            }
            exportFilename="egms-shipments"
            create={
              canCreate && organizationId
                ? {
                    label: t(locale, "ops.createShipment"),
                    title: t(locale, "ops.createShipment"),
                    description: t(locale, "ops.shipmentsBody"),
                    form: (
                      <CreateShipmentForm
                        locale={locale}
                        organizationId={organizationId}
                        facilities={facilities}
                      />
                    ),
                  }
                : undefined
            }
            edit={
              canUpdate && organizationId
                ? {
                    title: t(locale, "ops.allocateEntities"),
                    forms: Object.fromEntries(
                      shipments.map((item) => [
                        item.id,
                        <ShipmentLoadForms
                          key={item.id}
                          locale={locale}
                          organizationId={organizationId}
                          shipmentId={item.id}
                        />,
                      ]),
                    ),
                  }
                : undefined
            }
            rowIds={shipments.map((item) => item.id)}
            searchValues={shipments.map((item) =>
              [item.reference, item.status, item.id].filter(Boolean).join(" "),
            )}
            columns={[
              t(locale, "common.code"),
              t(locale, "ops.source"),
              t(locale, "ops.destination"),
              t(locale, "common.status"),
            ]}
            empty={t(locale, "ops.emptyShipments")}
            rows={shipments.map((item) => [
              <span key={`${item.id}-r`} className="font-mono">
                {item.reference ?? item.id.slice(0, 8)}
              </span>,
              facilityName(item.sourceFacilityId),
              facilityName(item.destinationFacilityId),
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
            ])}
          />
        </ListSection>
      </PageListShell>
    </>
  );
}
