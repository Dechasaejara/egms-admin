import Link from "next/link";
import {
  activateGatewayAction,
  provisionGatewayAction,
  registerEdgeDeviceAction,
  revokeDeviceAction,
  rotateDeviceKeyAction,
  rotateGatewayKeyAction,
  suspendDeviceAction,
  suspendGatewayAction,
} from "@/lib/actions/operations";
import { listEdgeDevices, listEdgeGateways } from "@/lib/api/edge";
import { listOrganizations } from "@/lib/api/organizations";
import { listAllFacilities } from "@/lib/platform-lists";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canApproveStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

const DEVICE_TYPES = ["SCANNER", "VALIDATION_DEVICE", "PACKAGING_DEVICE", "SENSOR", "OTHER"];

export default async function EdgePage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  const { organizationId } = await searchParams;
  const canProvision = canApproveStamps(user);
  const [organizations, facilities] = await Promise.all([
    query((token) => listOrganizations(token)),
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
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationId}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        {!organizationId ? <p className="ui-section-desc">{t(locale, "ops.selectOrg")}</p> : null}
        {canProvision && organizationId ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <MutationForm action={provisionGatewayAction} locale={locale} className="card grid gap-4 p-5">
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
              <SubmitButton locale={locale}>{t(locale, "ops.provisionGateway")}</SubmitButton>
            </MutationForm>
            <MutationForm action={registerEdgeDeviceAction} locale={locale} className="card grid gap-4 p-5">
              <input type="hidden" name="organizationId" value={organizationId} />
              <DropdownField
                locale={locale}
                label={t(locale, "common.facility")}
                name="facilityId"
                required
                options={facilityOptions.map((facility) => ({
                  value: facility.id,
                  label: facility.nameEn,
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
              <SubmitButton locale={locale}>{t(locale, "ops.registerDevice")}</SubmitButton>
            </MutationForm>
          </div>
        ) : null}
        {gateways?.ok ? (
          <DataGrid
            locale={locale}
            features={{ filters: true, edit: false }}
            rowIds={gateways.data.map((item) => item.id)}
            columns={[
              t(locale, "ops.gatewayCode"),
              t(locale, "common.facility"),
              t(locale, "common.status"),
              t(locale, "ops.lastSeen"),
              t(locale, "common.actions"),
            ]}
            empty={t(locale, "ops.emptyGateways")}
            rows={gateways.data.map((item) => {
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
                canProvision ? (
                  <div key={`${item.id}-a`} className="flex flex-wrap gap-2">
                    <MutationForm action={rotateGatewayKeyAction.bind(null, item.id)} locale={locale}>
                      <SubmitButton locale={locale} variant="ghost">{t(locale, "ops.rotateKey")}</SubmitButton>
                    </MutationForm>
                    <MutationForm action={suspendGatewayAction.bind(null, item.id)} locale={locale}>
                      <SubmitButton locale={locale} variant="ghost">{t(locale, "ops.suspend")}</SubmitButton>
                    </MutationForm>
                    <MutationForm action={activateGatewayAction.bind(null, item.id)} locale={locale}>
                      <SubmitButton locale={locale} variant="ghost">{t(locale, "ops.activate")}</SubmitButton>
                    </MutationForm>
                  </div>
                ) : (
                  "—"
                ),
              ];
            })}
          />
        ) : null}
        {devices?.ok ? (
          <DataGrid
            locale={locale}
            features={{ filters: true, edit: false }}
            rowIds={devices.data.map((item) => item.id)}
            columns={[
              t(locale, "ops.deviceCode"),
              t(locale, "ops.deviceType"),
              t(locale, "common.status"),
              t(locale, "ops.lastSeen"),
              t(locale, "common.actions"),
            ]}
            empty={t(locale, "ops.emptyDevices")}
            rows={devices.data.map((item) => [
              <span key={`${item.id}-c`} className="font-mono">{item.deviceCode ?? item.id.slice(0, 8)}</span>,
              item.type ?? "—",
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
              formatDate(item.lastSeenAt, locale),
              canProvision ? (
                <div key={`${item.id}-a`} className="flex flex-wrap gap-2">
                  <MutationForm action={rotateDeviceKeyAction.bind(null, item.id)} locale={locale}>
                    <SubmitButton locale={locale} variant="ghost">{t(locale, "ops.rotateKey")}</SubmitButton>
                  </MutationForm>
                  <MutationForm action={suspendDeviceAction.bind(null, item.id)} locale={locale}>
                    <SubmitButton locale={locale} variant="ghost">{t(locale, "ops.suspend")}</SubmitButton>
                  </MutationForm>
                  <MutationForm action={revokeDeviceAction.bind(null, item.id)} locale={locale}>
                    <SubmitButton locale={locale} variant="danger">{t(locale, "ops.revoke")}</SubmitButton>
                  </MutationForm>
                </div>
              ) : (
                "—"
              ),
            ])}
          />
        ) : null}
      </PageListShell>
    </>
  );
}
