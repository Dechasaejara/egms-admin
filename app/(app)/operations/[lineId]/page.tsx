import { notFound } from "next/navigation";
import {
  cancelSwitchAction,
  startLineAction,
  switchLineAction,
} from "@/lib/actions/operations";
import { getProductionLineOperations } from "@/lib/api/production-operations";
import { HeartbeatControls } from "@/components/operations/HeartbeatControls";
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
import { PageFailure } from "@/components/ui/QueryState";
import { canOperateProductionLine } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { heartbeatIsFresh } from "@/lib/datetime";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";

export default async function LineOperationsPage({
  params,
}: {
  params: Promise<{ lineId: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  const { lineId } = await params;
  const line = await queryRecord((token) => getProductionLineOperations(token, lineId));
  if (!line.ok) {
    if (line.error.status === 404) notFound();
    return <PageFailure locale={locale} error={line.error} />;
  }
  const row = line.data;
  const canOperate = canOperateProductionLine(user);
  const machine = (row.operationalStatus ?? "").toUpperCase();
  const fresh = heartbeatIsFresh(row.lastHeartbeatAt);
  const faulted = Boolean(row.faultMessage) || machine.includes("FAULT");
  const stopping = machine === "STOPPING";
  const canStart = fresh && !faulted && !stopping && (machine === "IDLE" || machine === "PAUSED");
  const canSwitch = !stopping && machine === "RUNNING";
  const canCancel = !stopping && Boolean(row.pendingSwitch);

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.nameEn ?? t(locale, "ops.lineConsole")}
        status={row.operationalStatus}
        description={row.faultMessage ?? t(locale, "ops.operationsBody")}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "ops.operationalStatus")} value={row.operationalStatus} />
              <DetailField label={t(locale, "ops.remainingPrintable")} value={String(row.remainingPrintable ?? "—")} />
              <DetailField label={t(locale, "ops.lastSeen")} value={formatDate(row.lastHeartbeatAt, locale)} />
              <DetailField label={t(locale, "common.status")} value={row.currentRun?.status} />
              <DetailField label={t(locale, "ops.switchRun")} value={row.pendingSwitch?.mode} />
              <DetailField label={t(locale, "ops.heartbeatState")} value={fresh ? t(locale, "ops.heartbeatFresh") : t(locale, "ops.heartbeatStale")} />
            </DetailFieldGrid>
            <MaintenanceNote locale={locale} tag={resolveMaintenanceTag(row)} />
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "ops.lineConsole")}>
            {canOperate ? (
              <>
              {stopping ? <p className="ui-section-desc">{t(locale, "ops.stopping")}</p> : null}
              <HeartbeatControls locale={locale} productionLineId={lineId} />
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
