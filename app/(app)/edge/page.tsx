import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import Link from "next/link";
import { provisionGatewayAction, registerEdgeDeviceAction } from "@/lib/actions/operations";
import { listEdgeDevices, listEdgeGateways } from "@/lib/api/edge";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listAllFacilities } from "@/lib/platform-lists";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { ListSection, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ButtonLink } from "@/components/ui/Button";
import { canApproveStamps, canReadStamps } from "@/lib/auth/permissions";
import { requireAdminPortalSession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";

const DEVICE_TYPES = [
  "SCANNER",
  "CAMERA",
  "VALIDATION_DEVICE",
  "PACKAGING_DEVICE",
  "SENSOR",
  "PRODUCTION_LINE_CONTROLLER",
  "OTHER",
] as const;

export default async function EdgePage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireAdminPortalSession();
  if (!canReadStamps(user)) return <ForbiddenState locale={locale} />;
  const params = await searchParams;
  const organizationId = await resolveOrganizationScope(params.organizationId);
  const canProvision = canApproveStamps(user);
  const [organizations, facilities] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    query((token) => listAllFacilities(token)),
  ]);
  const gateways = organizationId
    ? await query((token) => listEdgeGateways(token, organizationId))
    : null;
  const devices = organizationId
    ? await query((token) => listEdgeDevices(token, organizationId))
    : null;
  if (gateways && !gateways.ok) return <PageFailure locale={locale} error={gateways.error} />;
  if (devices && !devices.ok) return <PageFailure locale={locale} error={devices.error} />;

  const facilityOptions = (facilities.ok ? facilities.data : []).filter(
    (facility) => !organizationId || facility.organizationId === organizationId,
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.edgeTitle")}
        description={t(locale, "ops.edgeBody")}
        actions={
          <>
            <ButtonLink href="/devices" variant="secondary">
              {t(locale, "ops.edgeMonitorLink")}
            </ButtonLink>
            {organizations.ok ? (
              <OrganizationScopeFilter
                locale={locale}
                organizations={organizations.data}
                value={organizationId}
              />
            ) : (
              <SectionFailure locale={locale} error={organizations.error} />
            )}
          </>
        }
      />
      <p className="ui-section-desc mb-4 max-w-3xl">{t(locale, "ops.edgeNoOfflinePull")}</p>
      <PageListShell>
        {!organizationId ? <p className="ui-section-desc">{t(locale, "ops.selectOrg")}</p> : null}
        <ListSection title={t(locale, "ops.gateways")}>
        <DataGrid
            locale={locale}
            features={LIST_GRID_FEATURES}
            viewHref={organizationId ? `/edge/gateways/{id}?organizationId=${organizationId}` : undefined}
            exportFilename="egms-edge-gateways"
            create={
              canProvision && organizationId
                ? {
                    label: t(locale, "ops.provisionGateway"),
                    title: t(locale, "ops.provisionGateway"),
                    description: t(locale, "ops.edgeBody"),
                    form: (
                      <MutationForm action={provisionGatewayAction} locale={locale} className="grid gap-4">
                        <input type="hidden" name="organizationId" value={organizationId} />
                        <DropdownField
                          locale={locale}
                          label={t(locale, "common.facility")}
                          name="facilityId"
                          required
                          options={facilityOptions.map((facility) => ({
                            value: facility.id,
                            label: facility.nameEn,
                            searchText: `${facility.nameEn} ${facility.nameAm ?? ""}`,
                          }))}
                        />
                        <Field label={t(locale, "ops.gatewayCode")}>
                          <input className="field font-mono" name="gatewayCode" required />
                        </Field>
                        <Field label={t(locale, "ops.hardwareSerial")}>
                          <input className="field" name="hardwareSerial" required />
                        </Field>
                        <SubmitButton locale={locale} className="w-full sm:ml-auto sm:w-auto">
                          {t(locale, "ops.provisionGateway")}
                        </SubmitButton>
                      </MutationForm>
                    ),
                  }
                : undefined
            }
            rowIds={(gateways?.ok ? gateways.data : []).map((item) => item.id)}
            columns={[
              t(locale, "ops.gatewayCode"),
              t(locale, "common.facility"),
              t(locale, "common.status"),
              t(locale, "ops.lastSeen"),
            ]}
            empty={t(locale, "ops.emptyGateways")}
            rows={(gateways?.ok ? gateways.data : []).map((item) => {
              const facility = facilityOptions.find((row) => row.id === item.facilityId);
              return [
                <span key={`${item.id}-c`} className="font-mono">{item.gatewayCode ?? item.id.slice(0, 8)}</span>,
                facility ? (
                  <Link key={`${item.id}-f`} href={`/facilities/${facility.id}`} className="ui-link">
                    <BilingualName en={facility.nameEn} am={facility.nameAm} locale={locale} />
                  </Link>
                ) : (
                  "—"
                ),
                <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
                formatDate(item.lastSeenAt, locale),
              ];
            })}
          />
        </ListSection>
        <ListSection title={t(locale, "ops.fleetDevices")}>
        <DataGrid
            locale={locale}
            features={LIST_GRID_FEATURES}
            viewHref={organizationId ? `/edge/devices/{id}?organizationId=${organizationId}` : undefined}
            exportFilename="egms-edge-devices"
            create={
              canProvision && organizationId
                ? {
                    label: t(locale, "ops.registerDevice"),
                    title: t(locale, "ops.registerDevice"),
                    description: t(locale, "ops.edgeBody"),
                    form: (
                      <MutationForm action={registerEdgeDeviceAction} locale={locale} className="grid gap-4">
                        <input type="hidden" name="organizationId" value={organizationId} />
                        <DropdownField
                          locale={locale}
                          label={t(locale, "common.facility")}
                          name="facilityId"
                          required
                          options={facilityOptions.map((facility) => ({
                            value: facility.id,
                            label: facility.nameEn,
                            searchText: `${facility.nameEn} ${facility.nameAm ?? ""}`,
                          }))}
                        />
                        <Field label={t(locale, "ops.deviceCode")}>
                          <input className="field font-mono" name="deviceCode" required />
                        </Field>
                        <DropdownField
                          locale={locale}
                          label={t(locale, "ops.deviceType")}
                          name="type"
                          required
                          options={DEVICE_TYPES.map((type) => ({ value: type, label: type }))}
                        />
                        {gateways?.ok && gateways.data.length > 0 ? (
                          <DropdownField
                            locale={locale}
                            label={t(locale, "ops.edgeGatewayOptional")}
                            name="edgeGatewayId"
                            options={[
                              { value: "", label: t(locale, "common.none") },
                              ...gateways.data.map((gw) => ({
                                value: gw.id,
                                label: gw.gatewayCode ?? gw.id.slice(0, 8),
                              })),
                            ]}
                            searchable={false}
                          />
                        ) : null}
                        <Field label={t(locale, "ops.productionLineIdOptional")}>
                          <input className="field min-h-11 font-mono" name="productionLineId" />
                        </Field>
                        <SubmitButton locale={locale} className="w-full sm:ml-auto sm:w-auto">
                          {t(locale, "ops.registerDevice")}
                        </SubmitButton>
                      </MutationForm>
                    ),
                  }
                : undefined
            }
            rowIds={(devices?.ok ? devices.data : []).map((item) => item.id)}
            columns={[
              t(locale, "ops.deviceCode"),
              t(locale, "ops.deviceType"),
              t(locale, "common.status"),
              t(locale, "ops.lastSeen"),
            ]}
            empty={t(locale, "ops.emptyDevices")}
            rows={(devices?.ok ? devices.data : []).map((item) => [
              <span key={`${item.id}-c`} className="font-mono">{item.deviceCode ?? item.id.slice(0, 8)}</span>,
              item.type ?? "—",
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
              formatDate(item.lastSeenAt, locale),
            ])}
          />
        </ListSection>
      </PageListShell>
    </>
  );
}
