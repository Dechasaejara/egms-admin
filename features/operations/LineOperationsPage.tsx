import "server-only";

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import {
  cancelSwitchAction,
  startLineAction,
  switchLineAction,
} from "@/lib/actions/operations";
import {
  getOperationsLineForFeature,
  getProductionLine,
} from "@/features/operations/api";
import { LINE_SWITCH_MODES } from "@/features/operations/schemas";
import { LineFactoryPrintPanel } from "@/features/operations/components/LineFactoryPrintPanel";
import { LineOperationsLiveRefresh } from "@/features/operations/components/LineOperationsLiveRefresh";
import { HeartbeatControls } from "@/features/operations/components/HeartbeatControls";
import { LinePrintersPanel } from "@/features/operations/components/LinePrintersPanel";
import { listPrintersOnLine } from "@/lib/line-printers";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  earliestPendingPullExpiresAt,
  linePrintPullActive,
} from "@/lib/line-print-activity";
import { MaintenanceNote } from "@/features/operations/components/MaintenanceNote";
import { resolveMaintenanceTag } from "@/lib/maintenance-tag";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import {
  CardSkeleton,
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import {
  canOperateProductionLine,
  canReadProductionBoard,
} from "@/lib/auth/permissions";
import { heartbeatIsFresh } from "@/lib/datetime";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";

async function loadLineOperationsModel(actor: AuthUser, lineId: string) {
  if (!canReadProductionBoard(actor)) return { kind: "forbidden" as const };

  const line = await queryRecord((token) =>
    getOperationsLineForFeature(token, lineId),
  );
  if (!line.ok) {
    if (line.error.status === 404) notFound();
    return { kind: "error" as const, error: line.error };
  }
  return { kind: "ok" as const, data: line.data };
}

export async function LineOperationsPage({
  locale,
  actor,
  lineId,
}: {
  locale: Locale;
  actor: AuthUser;
  lineId: string;
}) {
  const model = await loadLineOperationsModel(actor, lineId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const row = model.data;
  const facilityId = row.facility?.id;
  const lineTitle =
    locale === "am"
      ? row.nameAm || row.nameEn || t(locale, "ops.lineConsole")
      : row.nameEn || t(locale, "ops.lineConsole");
  const entityCode = row.nameEn?.trim()
    ? row.nameEn.length > 16
      ? `${row.nameEn.slice(0, 12)}…`
      : row.nameEn
    : lineId.slice(0, 8);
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
  const canOperate = canOperateProductionLine(actor);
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
  const running = machine === "RUNNING";
  const facilityLabel = facilityId ? (
    <Link href={`/facilities/${facilityId}`} className="ui-link">
      <BilingualName
        en={row.facility?.nameEn ?? facilityId.slice(0, 8)}
        am={row.facility?.nameAm}
        locale={locale}
      />
    </Link>
  ) : null;

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/operations"
        parentLabel={t(locale, "nav.lineOperations")}
        currentLabel={lineTitle}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="line"
        ariaLabel={t(locale, "common.entitySummary")}
        title={
          <BilingualName
            en={row.nameEn ?? t(locale, "ops.lineConsole")}
            am={row.nameAm}
            locale={locale}
          />
        }
        subtitle={row.faultMessage ?? t(locale, "ops.operationsBody")}
        verified={running && fresh && !faulted}
        verifiedLabel={t(locale, "common.verified")}
        status={row.operationalStatus}
        meta={[
          {
            id: "facility",
            label: t(locale, "common.facility"),
            value: facilityLabel ?? undefined,
            icon: "facility",
          },
          {
            id: "remaining",
            label: t(locale, "ops.remainingPrintable"),
            value:
              row.remainingPrintable !== undefined && row.remainingPrintable !== null
                ? String(row.remainingPrintable)
                : undefined,
            icon: "stamp",
          },
          {
            id: "heartbeat",
            label: t(locale, "ops.lastSeen"),
            value: formatDate(row.lastHeartbeatAt, locale),
            icon: "calendar",
          },
          {
            id: "pulse",
            label: t(locale, "ops.heartbeatState"),
            value: fresh ? t(locale, "ops.heartbeatFresh") : t(locale, "ops.heartbeatStale"),
            icon: "refresh",
          },
        ]}
      />

      {pullActive ? <LineOperationsLiveRefresh locale={locale} active /> : null}

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "machine",
            label: t(locale, "ops.operationalStatus"),
            value: row.operationalStatus ?? "—",
            tone: faulted ? "gold" : running ? "teal" : "blue",
            icon: "line",
            tabId: "line-operations-overview",
          },
          {
            id: "remaining",
            label: t(locale, "ops.remainingPrintable"),
            value:
              row.remainingPrintable !== undefined && row.remainingPrintable !== null
                ? String(row.remainingPrintable)
                : "—",
            tone: "primary",
            icon: "stamp",
          },
          {
            id: "heartbeat",
            label: t(locale, "ops.heartbeatState"),
            value: fresh ? t(locale, "ops.heartbeatFresh") : t(locale, "ops.heartbeatStale"),
            tone: fresh ? "teal" : "gold",
            icon: "refresh",
          },
          {
            id: "run",
            label: t(locale, "common.status"),
            value: row.currentRun?.status ?? "—",
            tone: "blue",
            icon: "record",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="line-operations-overview"
              title={t(locale, "ops.operationsTitle")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "ops.operationsTitle")}
                    description={t(locale, "ops.operationsBody")}
                    icon="line"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="facility"
                        label={t(locale, "common.facility")}
                        value={facilityLabel ?? "—"}
                      />
                      <DetailField
                        icon="line"
                        label={t(locale, "ops.operationalStatus")}
                        value={row.operationalStatus}
                      />
                      <DetailField
                        icon="stamp"
                        label={t(locale, "ops.remainingPrintable")}
                        value={String(row.remainingPrintable ?? "—")}
                      />
                      <DetailField
                        icon="calendar"
                        label={t(locale, "ops.lastSeen")}
                        value={formatDate(row.lastHeartbeatAt, locale)}
                      />
                      <DetailField
                        icon="record"
                        label={t(locale, "common.status")}
                        value={row.currentRun?.status}
                      />
                      <DetailField
                        icon="refresh"
                        label={t(locale, "ops.switchRun")}
                        value={row.pendingSwitch?.mode}
                      />
                      <DetailField
                        icon="shield"
                        label={t(locale, "ops.heartbeatState")}
                        value={
                          fresh
                            ? t(locale, "ops.heartbeatFresh")
                            : t(locale, "ops.heartbeatStale")
                        }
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
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "ops.lineConsole")}
                    description={
                      canOperate
                        ? t(locale, "ops.heartbeatHint")
                        : t(locale, "ops.taxReadOnly")
                    }
                    status={row.operationalStatus}
                    statusMessage={
                      row.faultMessage ? (
                        <span>{row.faultMessage}</span>
                      ) : (
                        <>
                          {t(locale, "common.statusCurrently")}{" "}
                          <strong>{row.operationalStatus ?? "—"}</strong>
                        </>
                      )
                    }
                  >
                    {canOperate ? (
                      <>
                        {stopping ? (
                          <p className="ui-section-desc">{t(locale, "ops.stopping")}</p>
                        ) : null}
                        <HeartbeatControls locale={locale} productionLineId={lineId} canOperate />
                        {canStart ? (
                          <MutationForm
                            action={startLineAction.bind(null, lineId)}
                            locale={locale}
                            className="grid gap-4"
                          >
                            <TextField
                              label={t(locale, "common.product")}
                              name="productId"
                              required
                              className="font-mono"
                            />
                            <TextField
                              label={t(locale, "catalog.variants")}
                              name="productVariantId"
                              required
                              className="font-mono"
                            />
                            <TextField
                              label={t(locale, "common.batch")}
                              name="stampBatchId"
                              required
                              className="font-mono"
                            />
                            <TextField label={t(locale, "common.reason")} name="reason" required />
                            <SubmitButton locale={locale}>{t(locale, "ops.startRun")}</SubmitButton>
                          </MutationForm>
                        ) : null}
                        {canSwitch ? (
                          <MutationForm
                            action={switchLineAction.bind(null, lineId)}
                            locale={locale}
                            className="grid gap-4"
                          >
                            <MaintenanceNote locale={locale} tag={resolveMaintenanceTag(row)} />
                            <TextField
                              label={t(locale, "common.product")}
                              name="productId"
                              required
                              className="font-mono"
                            />
                            <TextField
                              label={t(locale, "catalog.variants")}
                              name="productVariantId"
                              required
                              className="font-mono"
                            />
                            <TextField
                              label={t(locale, "common.batch")}
                              name="stampBatchId"
                              required
                              className="font-mono"
                            />
                            <DropdownField
                              locale={locale}
                              label={t(locale, "ops.switchRun")}
                              name="mode"
                              required
                              defaultValue="IMMEDIATE"
                              options={LINE_SWITCH_MODES.map((mode) => ({
                                value: mode,
                                label: mode,
                              }))}
                            />
                            <TextField
                              label={t(locale, "common.quantity")}
                              name="afterCount"
                              inputMode="numeric"
                            />
                            <TextField label={t(locale, "common.reason")} name="reason" required />
                            <SubmitButton locale={locale} variant="ghost">
                              {t(locale, "ops.switchRun")}
                            </SubmitButton>
                          </MutationForm>
                        ) : null}
                        {canCancel ? (
                          <MutationForm
                            action={cancelSwitchAction.bind(null, lineId)}
                            locale={locale}
                            className="grid gap-4"
                          >
                            <TextField label={t(locale, "common.reason")} name="reason" required />
                            <SubmitButton locale={locale} variant="ghost">
                              {t(locale, "ops.cancelSwitch")}
                            </SubmitButton>
                          </MutationForm>
                        ) : null}
                      </>
                    ) : (
                      <p>{t(locale, "ops.taxReadOnly")}</p>
                    )}
                  </DetailLifecyclePanel>
                }
              />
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
                  user={actor}
                  facilityId={facilityId}
                  productionLineId={lineId}
                  lineCommissioned={lineCommissioned}
                  attachedPrinters={printerRows}
                />
              </Suspense>
            ) : null}
          </>
        }
      />
    </>
  );
}