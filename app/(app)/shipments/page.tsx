import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import {
  allocateShipmentAction,
  createShipmentAction,
  createTraceEntityAction,
  dispatchShipmentAction,
  packEntityAction,
  receiveShipmentAction,
  sealEntityAction,
  unpackEntityAction,
} from "@/lib/actions/operations";
import { listFacilities } from "@/lib/api/facilities";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { queryShipments, queryTraceEntities } from "@/lib/api/trace";
import type { Facility } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { ListSection, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canCreateTrace, canReadTrace, canUpdateTrace } from "@/lib/auth/permissions";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

const PACK_TYPES = ["PACKAGE", "CASE", "CARTON", "PALLET"];

function facilityOptions(locale: Locale, facilities: Facility[]) {
  return facilities.map((facility) => ({
    value: facility.id,
    label: localizedLabel(locale, facility.nameEn, facility.nameAm),
  }));
}

export default async function ShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadTrace(user)) return <ForbiddenState locale={locale} />;

    const organizationId = await resolveOrganizationScope(params.organizationId);
  const canCreate = Boolean(organizationId) && canCreateTrace(user);
  const canUpdate = Boolean(organizationId) && canUpdateTrace(user);
  const [organizations, facilities, entities, shipments] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    organizationId ? query((token) => listFacilities(token, organizationId)) : Promise.resolve(null),
    organizationId ? query((token) => queryTraceEntities(token, organizationId)) : Promise.resolve(null),
    organizationId ? query((token) => queryShipments(token, organizationId)) : Promise.resolve(null),
  ]);
  if (entities && !entities.ok) return <PageFailure locale={locale} error={entities.error} />;
  if (shipments && !shipments.ok) return <PageFailure locale={locale} error={shipments.error} />;

  const facilityRows = facilities?.ok ? facilities.data : [];
  const options = facilityOptions(locale, facilityRows);
  const entityResult = entities?.ok ? entities.data : { items: [] as const, listUnavailable: false };
  const shipmentResult = shipments?.ok ? shipments.data : { items: [] as const, listUnavailable: false };
  const entityRows = entityResult.items;
  const shipmentRows = shipmentResult.items;
  const traceListUnavailable =
    Boolean(organizationId) &&
    (entityResult.listUnavailable === true || shipmentResult.listUnavailable === true);
  const facilityName = (id?: string | null) =>
    facilityRows.find((facility) => facility.id === id)?.nameEn ?? "—";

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
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        {!organizationId ? <p className="ui-section-desc">{t(locale, "ops.selectOrg")}</p> : null}
        {traceListUnavailable ? (
          <p className="ui-section-desc mb-4 max-w-3xl">{t(locale, "ops.traceListUnavailable")}</p>
        ) : null}
        <ListSection title={t(locale, "ops.packs")}>
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          viewHref={organizationId ? `/shipments/entities/{id}?organizationId=${organizationId}` : undefined}
          exportFilename="egms-packs"
          create={
            canCreate
              ? {
                  label: t(locale, "ops.createEntity"),
                  title: t(locale, "ops.createEntity"),
                  description: t(locale, "ops.shipmentsBody"),
                  form: (
                    <MutationForm
                      action={createTraceEntityAction}
                      locale={locale}
                      refreshOnSettle
                      className="grid gap-4"
                    >
                      <input type="hidden" name="organizationId" value={organizationId} />
                      <DropdownField
                        locale={locale}
                        label={t(locale, "ops.entityType")}
                        name="entityType"
                        required
                        options={PACK_TYPES.map((value) => ({ value, label: value }))}
                      />
                      <Field label={t(locale, "ops.externalId")}>
                        <input className="field font-mono" name="externalIdentifier" required />
                      </Field>
                      <DropdownField
                        locale={locale}
                        label={t(locale, "common.facility")}
                        name="facilityId"
                        options={options}
                      />
                      <SubmitButton locale={locale} className="w-full sm:ml-auto sm:w-auto">
                        {t(locale, "ops.createEntity")}
                      </SubmitButton>
                    </MutationForm>
                  ),
                }
              : undefined
          }
          edit={
            canUpdate
              ? {
                  title: t(locale, "ops.pack"),
                  forms: Object.fromEntries(
                    entityRows.map((item) => [
                      item.id,
                      <div key={item.id} className="grid gap-4">
                        <MutationForm action={packEntityAction} locale={locale} className="grid gap-3">
                          <input type="hidden" name="organizationId" value={organizationId} />
                          <input type="hidden" name="entityId" value={item.id} />
                          <Field label={t(locale, "ops.stampIds")}>
                            <textarea className="field min-h-20 font-mono" name="stampIds" />
                          </Field>
                          <Field label={t(locale, "ops.childEntityIds")}>
                            <textarea className="field min-h-16 font-mono" name="childEntityIds" />
                          </Field>
                          <SubmitButton locale={locale}>{t(locale, "ops.pack")}</SubmitButton>
                        </MutationForm>
                        <MutationForm action={sealEntityAction} locale={locale}>
                          <input type="hidden" name="organizationId" value={organizationId} />
                          <input type="hidden" name="entityId" value={item.id} />
                          <SubmitButton locale={locale} variant="secondary">{t(locale, "ops.seal")}</SubmitButton>
                        </MutationForm>
                        <MutationForm action={unpackEntityAction} locale={locale} className="grid gap-3">
                          <input type="hidden" name="organizationId" value={organizationId} />
                          <input type="hidden" name="entityId" value={item.id} />
                          <Field label={t(locale, "ops.stampIds")}>
                            <textarea className="field min-h-16 font-mono" name="stampIds" />
                          </Field>
                          <SubmitButton locale={locale} variant="ghost">{t(locale, "ops.unpack")}</SubmitButton>
                        </MutationForm>
                      </div>,
                    ]),
                  ),
                }
              : undefined
          }
          rowIds={entityRows.map((item) => item.id)}
          searchValues={entityRows.map((item) =>
            [item.externalIdentifier, item.entityType, item.status].filter(Boolean).join(" "),
          )}
          columns={[
            t(locale, "ops.externalId"),
            t(locale, "ops.entityType"),
            t(locale, "common.facility"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "ops.emptyPacks")}
          rows={entityRows.map((item) => [
            <span key={`${item.id}-e`} className="font-mono">{item.externalIdentifier ?? item.id.slice(0, 8)}</span>,
            item.entityType ?? "—",
            facilityName(item.facilityId),
            <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
          ])}
        />
        </ListSection>
        <ListSection title={t(locale, "nav.shipments")}>
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          viewHref={organizationId ? `/shipments/loads/{id}?organizationId=${organizationId}` : undefined}
          exportFilename="egms-shipments"
          create={
            canCreate
              ? {
                  label: t(locale, "ops.createShipment"),
                  title: t(locale, "ops.createShipment"),
                  description: t(locale, "ops.shipmentsBody"),
                  form: (
                    <MutationForm
                      action={createShipmentAction}
                      locale={locale}
                      refreshOnSettle
                      className="grid gap-4"
                    >
                      <input type="hidden" name="organizationId" value={organizationId} />
                      <DropdownField
                        locale={locale}
                        label={t(locale, "ops.source")}
                        name="sourceFacilityId"
                        options={options}
                      />
                      <DropdownField
                        locale={locale}
                        label={t(locale, "ops.destination")}
                        name="destinationFacilityId"
                        options={options}
                      />
                      <Field label={t(locale, "ops.sourceName")}>
                        <input className="field" name="sourceName" autoComplete="off" />
                      </Field>
                      <Field label={t(locale, "ops.destinationName")}>
                        <input className="field" name="destinationName" autoComplete="off" />
                      </Field>
                      <SubmitButton locale={locale} className="w-full sm:ml-auto sm:w-auto">
                        {t(locale, "ops.createShipment")}
                      </SubmitButton>
                    </MutationForm>
                  ),
                }
              : undefined
          }
          edit={
            canUpdate
              ? {
                  title: t(locale, "ops.allocateEntities"),
                  forms: Object.fromEntries(
                    shipmentRows.map((item) => [
                      item.id,
                      <div key={item.id} className="grid gap-4">
                        <MutationForm action={allocateShipmentAction} locale={locale} className="grid gap-3">
                          <input type="hidden" name="organizationId" value={organizationId} />
                          <input type="hidden" name="shipmentId" value={item.id} />
                          <Field label={t(locale, "ops.entityIds")}>
                            <textarea className="field min-h-16 font-mono" name="entityIds" required />
                          </Field>
                          <SubmitButton locale={locale}>{t(locale, "ops.allocateEntities")}</SubmitButton>
                        </MutationForm>
                        <MutationForm action={dispatchShipmentAction} locale={locale}>
                          <input type="hidden" name="organizationId" value={organizationId} />
                          <input type="hidden" name="shipmentId" value={item.id} />
                          <SubmitButton locale={locale} variant="secondary">{t(locale, "ops.dispatch")}</SubmitButton>
                        </MutationForm>
                        <MutationForm action={receiveShipmentAction} locale={locale}>
                          <input type="hidden" name="organizationId" value={organizationId} />
                          <input type="hidden" name="shipmentId" value={item.id} />
                          <SubmitButton locale={locale} variant="secondary">{t(locale, "ops.receive")}</SubmitButton>
                        </MutationForm>
                      </div>,
                    ]),
                  ),
                }
              : undefined
          }
          rowIds={shipmentRows.map((item) => item.id)}
          searchValues={shipmentRows.map((item) =>
            [item.reference, item.status, item.id].filter(Boolean).join(" "),
          )}
          columns={[
            t(locale, "common.code"),
            t(locale, "ops.source"),
            t(locale, "ops.destination"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "ops.emptyShipments")}
          rows={shipmentRows.map((item) => [
            <span key={`${item.id}-r`} className="font-mono">{item.reference ?? item.id.slice(0, 8)}</span>,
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
