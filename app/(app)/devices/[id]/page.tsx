import { getFactoryDevice } from "@/lib/api/factory-print";
import { getFacility } from "@/lib/api/facilities";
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
import { canApproveStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";

export default async function FactoryDevicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canApproveStamps(user)) return <ForbiddenState locale={locale} />;

  const { id } = await params;
  const record = await queryRecord((token) => getFactoryDevice(token, id));
  if (!record.ok) return <PageFailure locale={locale} error={record.error} />;
  const row = record.data;

  const facility = row.facilityId
    ? await queryRecord((token) => getFacility(token, row.facilityId!))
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
            <HeaderFact label={t(locale, "ops.printerClass")}>{row.printerClass ?? "—"}</HeaderFact>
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
                    row.facilityId
                  )
                }
                mono={!facility?.ok}
              />
              <DetailField label={t(locale, "ops.printerClass")} value={row.printerClass} />
              <DetailField
                label={t(locale, "common.status")}
                value={<StatusBadge status={row.status} locale={locale} />}
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "ops.reclassify")}
            description={t(locale, "ops.reclassifyHint")}
          >
            <ReclassifyPrinterForm
              locale={locale}
              deviceId={row.id}
              printerClass={row.printerClass}
              aside
            />
          </LifecycleAside>
        }
      />
    </>
  );
}
