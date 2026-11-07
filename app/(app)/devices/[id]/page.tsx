import { DeviceMonitorPrintPanel } from "@/components/ops/DeviceMonitorPrintPanel";
import { getDeviceMonitor } from "@/lib/api/device-monitor";
import { getFactoryDevice } from "@/lib/api/factory-print";
import { getFacility } from "@/lib/api/facilities";
import type { DeviceMonitorRow, FactoryDevice } from "@/lib/api/types";
import { ReclassifyPrinterForm } from "@/components/forms/ReclassifyPrinterForm";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { HeaderFact, PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canApproveStamps, canReadDeviceMonitor } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryRecord } from "@/lib/query";

export default async function FactoryDevicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canReadDeviceMonitor(user)) return <ForbiddenState locale={locale} />;
  const canManage = canApproveStamps(user);

  const { id } = await params;
  const monitorResult = await query((token) => getDeviceMonitor(token, id));
  const record = monitorResult.ok
    ? monitorResult
    : await queryRecord((token) => getFactoryDevice(token, id));
  if (!record.ok) return <PageFailure locale={locale} error={record.error} />;

  const monitorRow: DeviceMonitorRow | null = monitorResult.ok ? monitorResult.data : null;
  const legacyRow: FactoryDevice | null = monitorResult.ok ? null : record.data;
  const row = monitorRow ?? legacyRow!;
  const printerClass =
    legacyRow?.printerClass ??
    monitorRow?.printerClass ??
    (monitorRow?.type === "PRINTER" ? "LINE" : undefined);
  const canReclassify =
    canManage && Boolean(printerClass || legacyRow || monitorRow?.type === "PRINTER");

  const facilityId = monitorRow?.facility?.id ?? legacyRow?.facilityId;
  const facility = facilityId
    ? await queryRecord((token) => getFacility(token, facilityId))
    : null;

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.deviceCode ?? id.slice(0, 8)}
        status={row.status}
        description={t(locale, "ops.deviceDetailBody")}
        meta={
          <>
            {monitorRow?.presence ? (
              <HeaderFact label={t(locale, "ops.presence")}>{monitorRow.presence}</HeaderFact>
            ) : null}
            <HeaderFact label={t(locale, "ops.printerClass")}>
              {monitorRow?.type ?? legacyRow?.printerClass ?? "—"}
            </HeaderFact>
            {facility?.ok ? (
              <HeaderFact label={t(locale, "common.facility")}>
                <BilingualName en={facility.data.nameEn} am={facility.data.nameAm} locale={locale} />
              </HeaderFact>
            ) : null}
          </>
        }
      />
      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField label={t(locale, "ops.deviceCode")} value={row.deviceCode} mono />
                <DetailField
                  label={t(locale, "common.facility")}
                  value={
                    facility?.ok ? (
                      <BilingualName
                        en={facility.data.nameEn}
                        am={facility.data.nameAm}
                        locale={locale}
                      />
                    ) : (
                      facilityId
                    )
                  }
                  mono={!facility?.ok}
                />
                {monitorRow?.lastSeenAt ? (
                  <DetailField
                    label={t(locale, "ops.lastSeenAt")}
                    value={monitorRow.lastSeenAt}
                  />
                ) : null}
                {monitorRow?.telemetry?.reportedState ? (
                  <DetailField
                    label={t(locale, "ops.reportedState")}
                    value={monitorRow.telemetry.reportedState}
                  />
                ) : null}
                <DetailField
                  label={t(locale, "common.status")}
                  value={<StatusBadge status={row.status} locale={locale} />}
                />
              </DetailFieldGrid>
            </DetailPanel>
            {monitorRow ? <DeviceMonitorPrintPanel locale={locale} row={monitorRow} /> : null}
          </>
        }
        aside={
          canReclassify ? (
            <LifecycleAside
              locale={locale}
              title={t(locale, "ops.reclassify")}
              description={t(locale, "ops.reclassifyHint")}
            >
              <ReclassifyPrinterForm
                locale={locale}
                deviceId={row.id}
                printerClass={printerClass}
                aside
              />
            </LifecycleAside>
          ) : null
        }
      />
    </>
  );
}
