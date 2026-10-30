import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { queryFactoryDevices } from "@/lib/api/factory-print";
import { listAllFacilities } from "@/lib/platform-lists";
import { ApprovePhysicalProfileForm } from "@/components/forms/ApprovePhysicalProfileForm";
import { OpenFactoryDeviceForm } from "@/components/forms/OpenFactoryDeviceForm";
import { RegisterPrinterForm } from "@/components/forms/RegisterPrinterForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { ListSection, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canApproveStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function DevicesPage() {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canApproveStamps(user)) return <ForbiddenState locale={locale} />;

  const [facilities, devicesResult] = await Promise.all([
    query((token) => listAllFacilities(token)),
    query((token) => queryFactoryDevices(token)),
  ]);
  if (!devicesResult.ok) return <PageFailure locale={locale} error={devicesResult.error} />;

  const { items: devices, listUnavailable } = devicesResult.data;
  const facilityById = new Map(
    (facilities.ok ? facilities.data : []).map((facility) => [facility.id, facility]),
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.devicesTitle")}
        description={t(locale, "ops.devicesBody")}
      />
      <PageListShell>
        <ListSection title={t(locale, "ops.registeredPrintersSection")}>
          {listUnavailable ? (
            <>
              <div
                className="mb-4 max-w-3xl rounded-[var(--radius-card)] border border-hairline bg-warning-soft px-4 py-3 text-sm leading-relaxed text-ink"
                role="status"
              >
                <p>{t(locale, "ops.devicesListUnavailable")}</p>
                <p className="mt-2 text-muted">{t(locale, "ops.devicesListUnavailableOps")}</p>
              </div>
              <OpenFactoryDeviceForm locale={locale} />
            </>
          ) : null}
          <DataGrid
            locale={locale}
            features={{ ...LIST_GRID_FEATURES, edit: false }}
            viewHref="/devices/{id}"
            exportFilename="egms-printers"
            create={
              facilities.ok
                ? {
                    label: t(locale, "ops.registerPrinter"),
                    title: t(locale, "ops.registerPrinter"),
                    description: t(locale, "ops.registerPrinterHint"),
                    form: <RegisterPrinterForm locale={locale} facilities={facilities.data} />,
                  }
                : undefined
            }
            rowIds={devices.map((item) => item.id)}
            searchValues={devices.map((item) => {
              const facility = item.facilityId ? facilityById.get(item.facilityId) : undefined;
              return [item.deviceCode, item.printerClass, item.status, facility?.nameEn, facility?.nameAm]
                .filter(Boolean)
                .join(" ");
            })}
            columns={[
              t(locale, "ops.deviceCode"),
              t(locale, "common.facility"),
              t(locale, "ops.printerClass"),
              t(locale, "common.status"),
            ]}
            empty={
              listUnavailable
                ? t(locale, "ops.emptyPrintersListMissing")
                : t(locale, "ops.emptyPrinters")
            }
            rows={devices.map((item) => {
              const facility = item.facilityId ? facilityById.get(item.facilityId) : undefined;
              return [
                <span key={`${item.id}-c`} className="font-mono">
                  {item.deviceCode ?? item.id.slice(0, 8)}
                </span>,
                facility ? (
                  <BilingualName key={`${item.id}-f`} en={facility.nameEn} am={facility.nameAm} locale={locale} />
                ) : (
                  "—"
                ),
                item.printerClass ?? "—",
                <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
              ];
            })}
          />
          {!facilities.ok ? <SectionFailure locale={locale} error={facilities.error} /> : null}
        </ListSection>

        <ListSection title={t(locale, "ops.physicalProfilesSection")}>
          <p className="text-muted mb-4 max-w-3xl text-sm leading-relaxed">
            {t(locale, "ops.approveProfileHint")}
          </p>
          <ApprovePhysicalProfileForm locale={locale} />
        </ListSection>
      </PageListShell>
    </>
  );
}
