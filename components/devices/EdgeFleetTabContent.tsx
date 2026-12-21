import Link from "next/link";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { provisionGatewayAction, registerEdgeDeviceAction } from "@/lib/actions/operations";
import { listEdgeDevices, listEdgeGateways } from "@/lib/api/edge";
import { listAllFacilities } from "@/lib/platform-lists";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { ListSection } from "@/components/ui/PageListShell";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  canManageFactoryDevice,
  canRegisterFactoryDevice,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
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

export async function EdgeFleetTabContent({
  locale,
  user,
  organizationId,
}: {
  locale: Locale;
  user: AuthUser;
  organizationId: string | undefined;
}) {
  const canProvisionGateway = canManageFactoryDevice(user);
  const canRegisterDevice = canRegisterFactoryDevice(user);
  const [facilities, gateways, devices] = await Promise.all([
    query((token) =>
      listAllFacilities(token, { organizationId: organizationId ?? undefined }),
    ),
    organizationId
      ? query((token) => listEdgeGateways(token, organizationId))
      : Promise.resolve(null),
    organizationId
      ? query((token) => listEdgeDevices(token, organizationId))
      : Promise.resolve(null),
  ]);

  if (gateways && !gateways.ok) return <PageFailure locale={locale} error={gateways.error} />;
  if (devices && !devices.ok) return <PageFailure locale={locale} error={devices.error} />;

  const facilityOptions = (facilities.ok ? facilities.data : []).filter(
    (facility) => !organizationId || facility.organizationId === organizationId,
  );

  return (
    <>
      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-ink-soft">
        {t(locale, "ops.edgeNoOfflinePull")}
      </p>
      {!organizationId ? (
        <p className="mb-4 text-sm text-muted">{t(locale, "ops.selectOrg")}</p>
      ) : null}
      {!facilities.ok ? <SectionFailure locale={locale} error={facilities.error} /> : null}
      <ListSection title={t(locale, "ops.gateways")}>
        <DataGrid
          locale={locale}
          features={SERVER_LIST_GRID_FEATURES}
          viewHref={
            organizationId ? `/edge/gateways/{id}?organizationId=${organizationId}` : undefined
          }
          exportFilename="egms-edge-gateways"
          create={
            canProvisionGateway && organizationId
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
            const href = organizationId
              ? `/edge/gateways/${item.id}?organizationId=${organizationId}`
              : `/edge/gateways/${item.id}`;
            return [
              <Link key={`${item.id}-c`} href={href} className="ui-link font-mono">
                {item.gatewayCode ?? item.id.slice(0, 8)}
              </Link>,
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
          features={SERVER_LIST_GRID_FEATURES}
          viewHref={
            organizationId ? `/edge/devices/{id}?organizationId=${organizationId}` : undefined
          }
          exportFilename="egms-edge-devices"
          create={
            canRegisterDevice && organizationId
              ? {
                  label: t(locale, "ops.registerDevice"),
                  title: t(locale, "ops.registerDevice"),
                  description: t(locale, "ops.edgeRegisterDeviceHint"),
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
          rows={(devices?.ok ? devices.data : []).map((item) => {
            const href = organizationId
              ? `/edge/devices/${item.id}?organizationId=${organizationId}`
              : `/edge/devices/${item.id}`;
            return [
            <Link key={`${item.id}-c`} href={href} className="ui-link font-mono">
              {item.deviceCode ?? item.id.slice(0, 8)}
            </Link>,
            item.type ?? "—",
            <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
            formatDate(item.lastSeenAt, locale),
          ];
          })}
        />
      </ListSection>
    </>
  );
}
