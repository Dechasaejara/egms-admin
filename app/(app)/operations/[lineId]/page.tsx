import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  cancelSwitchAction,
  startLineAction,
  switchLineAction,
} from "@/lib/actions/operations";
import { getProductionLine } from "@/lib/api/production-lines";
import { getProductionLineOperations } from "@/lib/api/production-operations";
import { LineFactoryPrintPanel } from "@/components/operations/LineFactoryPrintPanel";
import { LineOperationsLiveRefresh } from "@/components/operations/LineOperationsLiveRefresh";
import { LinePrintersPanel } from "@/components/operations/LinePrintersPanel";
import { HeartbeatControls } from "@/components/operations/HeartbeatControls";
import { listPrintersOnLine } from "@/lib/line-printers";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  earliestPendingPullExpiresAt,
  linePrintPullActive,
} from "@/lib/line-print-activity";
import { MaintenanceNote } from "@/components/platform/MaintenanceNote";
import { resolveMaintenanceTag } from "@/lib/maintenance-tag";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { CardSkeleton, ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { canOperateProductionLine, canReadProductionBoard } from "@/lib/auth/permissions";
import { heartbeatIsFresh } from "@/lib/datetime";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function LineOperationsPage({
  params,
}: {
  params: Promise<{ lineId: string }>;
}) {
  const [{ lineId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  if (!canReadProductionBoard(user)) return <ForbiddenState locale={locale} />;

  const line = await queryRecord((token) => getProductionLineOperations(token, lineId));
  if (!line.ok) {
    if (line.error.status === 404) notFound();
    return <PageFailure locale={locale} error={line.error} />;
  }
  const row = line.data;
  const facilityId = row.facility?.id;
  const [printers, lineMeta] = await Promise.all([
    facilityId
      ? query((token) => listPrintersOnLine(token, facilityId, lineId))
      : Promise.resolve({
          ok: true as const,
          data: [] as Awaited<ReturnType<typeof listPrintersOnLine>>,
        }),
    facilityId
      ? queryRecord((token) => getProductionLine(token, lineId))
      : Promise.resolve(null),
  ]);
  const lineCommissioned = lineMeta?.ok ? Boolean(lineMeta.data.commissionedAt) : false;
  const canOperate = canOperateProductionLine(user);
  const machine = (row.operationalStatus ?? "").toUpperCase();
  const fresh = heartbeatIsFresh(row.lastHeartbeatAt);
  const faulted = Boolean(row.faultMessage) || machine.includes("FAULT");
  const stopping = machine === "STOPPING";
  const canStart = fresh && !faulted && !stopping && (machine === "IDLE" || machine === "PAUSED");
  const canSwitch = !stopping && machine === "RUNNING";
  const canCancel = !stopping && Boolean(row.pendingSwitch);
  const printerRows = printers.ok ? printers.data : [];
  const pullActive = linePrintPullActive(printerRows);
  const pendingPullExpiresAt = earliestPendingPullExpiresAt(printerRows);
  const maintenanceTag = resolveMaintenanceTag(row);

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.nameEn ?? t(locale, "ops.lineConsole")}
        status={row.operationalStatus}
        description={row.faultMessage ?? t(locale, "ops.operationsBody")}
        breadcrumbLabels={{ [lineId]: row.nameEn ?? lineId.slice(0, 8) }}
      />
      {pullActive ? <LineOperationsLiveRefresh locale={locale} active /> : null}
      <DetailLayout
        main={
          <>
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "common.facility")}
                value={
                  facilityId ? (
                    <Link href={`/facilities/${facilityId}`} className="page-crumb-link">
                      <BilingualName
                        en={row.facility?.nameEn ?? facilityId.slice(0, 8)}
                        am={row.facility?.nameAm}
                        locale={locale}
                      />
                    </Link>
                  ) : (
                    "—"
                  )
                }
              />
              <DetailField label={t(locale, "ops.operationalStatus")} value={row.operationalStatus} />
              <DetailField label={t(locale, "ops.remainingPrintable")} value={String(row.remainingPrintable ?? "—")} />
              <DetailField label={t(locale, "ops.lastSeen")} value={formatDate(row.lastHeartbeatAt, locale)} />
              <DetailField label={t(locale, "common.status")} value={row.currentRun?.status} />
              <DetailField label={t(locale, "ops.switchRun")} value={row.pendingSwitch?.mode} />
              <DetailField
                label={t(locale, "ops.heartbeatState")}
                value={fresh ? t(locale, "ops.heartbeatFresh") : t(locale, "ops.heartbeatStale")}
              />
            </DetailFieldGrid>
            <MaintenanceNote locale={locale} tag={maintenanceTag} />
            {facilityId ? (
              <p className="mt-4 text-sm">
                <Link
                  href={`/facilities/${facilityId}/production-lines/${lineId}`}
                  className="ui-link"
                >
                  {t(locale, "ops.lineSetupLink")}
                </Link>
              </p>
            ) : null}
          </DetailPanel>
          {printers.ok ? (
            <LineFactoryPrintPanel
              locale={locale}
              productionLineId={lineId}
              remainingPrintable={row.remainingPrintable}
              printers={printerRows}
              pendingPullExpiresAt={pendingPullExpiresAt}
              pullActive={pullActive}
            />
          ) : (
            <DetailPanel
              title={t(locale, "ops.factoryPrintConsole")}
              description={t(locale, "ops.factoryPrintConsoleHint")}
            >
              <SectionFailure locale={locale} error={printers.error} />
            </DetailPanel>
          )}
          {facilityId ? (
            <Suspense fallback={<CardSkeleton />}>
              <LinePrintersPanel
                locale={locale}
                user={user}
                facilityId={facilityId}
                productionLineId={lineId}
                lineCommissioned={lineCommissioned}
                attachedPrinters={printerRows}
              />
            </Suspense>
          ) : null}
          </>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "ops.lineConsole")}>
            {canOperate ? (
              <>
              {stopping ? <p className="ui-section-desc">{t(locale, "ops.stopping")}</p> : null}
              <HeartbeatControls locale={locale} productionLineId={lineId} canOperate />
              {canStart ? (
              <MutationForm action={startLineAction.bind(null, lineId)} locale={locale} className="grid gap-4">
                <Field label={t(locale, "common.product")}>
                  <input className="field font-mono" name="productId" required />
                </Field>
                <Field label={t(locale, "catalog.variants")}>
                  <input className="field font-mono" name="productVariantId" required />
                </Field>
                <Field label={t(locale, "common.batch")}>
                  <input className="field font-mono" name="stampBatchId" required />
                </Field>
                <Field label={t(locale, "common.reason")}>
                  <input className="field" name="reason" required />
                </Field>
                <SubmitButton locale={locale}>{t(locale, "ops.startRun")}</SubmitButton>
              </MutationForm>
              ) : null}
              {canSwitch ? (
              <MutationForm action={switchLineAction.bind(null, lineId)} locale={locale} className="grid gap-4">
                <MaintenanceNote locale={locale} tag={resolveMaintenanceTag(row)} />
                <Field label={t(locale, "common.product")}>
                  <input className="field font-mono" name="productId" required />
                </Field>
                <Field label={t(locale, "catalog.variants")}>
                  <input className="field font-mono" name="productVariantId" required />
                </Field>
                <Field label={t(locale, "common.batch")}>
                  <input className="field font-mono" name="stampBatchId" required />
                </Field>
                <DropdownField
                  locale={locale}
                  label={t(locale, "ops.switchRun")}
                  name="mode"
                  required
                  defaultValue="IMMEDIATE"
                  options={[
                    { value: "IMMEDIATE", label: "IMMEDIATE" },
                    { value: "AFTER_COUNT", label: "AFTER_COUNT" },
                  ]}
                />
                <Field label={t(locale, "common.quantity")}>
                  <input className="field" name="afterCount" inputMode="numeric" />
                </Field>
                <Field label={t(locale, "common.reason")}>
                  <input className="field" name="reason" required />
                </Field>
                <SubmitButton locale={locale} variant="ghost">{t(locale, "ops.switchRun")}</SubmitButton>
              </MutationForm>
              ) : null}
              {canCancel ? (
              <MutationForm action={cancelSwitchAction.bind(null, lineId)} locale={locale} className="grid gap-4">
                <Field label={t(locale, "common.reason")}>
                  <input className="field" name="reason" required />
                </Field>
                <SubmitButton locale={locale} variant="ghost">{t(locale, "ops.cancelSwitch")}</SubmitButton>
              </MutationForm>
              ) : null}
              </>
            ) : (
              <p>{t(locale, "ops.taxReadOnly")}</p>
            )}
          </LifecycleAside>
        }
      />
    </>
  );
}
