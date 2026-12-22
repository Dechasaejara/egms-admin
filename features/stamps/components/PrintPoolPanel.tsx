import {
  closePrintPoolAction,
  movePrintRemainderAction,
  openPrintPoolAction,
} from "@/lib/actions/operations";
import { getPrintReconciliation } from "@/lib/api/factory-print";
import type { AuthUser, PrintReconciliation } from "@/lib/api/types";
import { canManagePrintPool, canReadPrintReconciliation } from "@/lib/auth/permissions";
import { Field } from "@/components/ui/Bilingual";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import Link from "next/link";
import { PrintPoolPullCountdown } from "@/features/operations/components/PrintPoolPullCountdown";
import { PrintReconciliationLiveRefresh } from "@/features/stamps/components/PrintReconciliationLiveRefresh";
import { SectionFailure } from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { inventoryListHref } from "@/features/inventory/components/InventoryListTabNav";
import { query } from "@/lib/query";

function metric(value: number | string | undefined) {
  return value == null || value === "" ? "—" : String(value);
}

export async function PrintPoolPanel({
  locale,
  user,
  stampBatchId,
  productionLineId,
  organizationId,
}: {
  locale: Locale;
  user: AuthUser;
  stampBatchId: string;
  productionLineId?: string;
  organizationId?: string;
}) {
  if (!canReadPrintReconciliation(user)) {
    return null;
  }
  const canManagePools = canManagePrintPool(user);
  const reconciliation = await query((token) =>
    getPrintReconciliation(token, stampBatchId),
  );

  const pulledPending =
    reconciliation.ok && reconciliation.data.pulledPending != null
      ? Number(reconciliation.data.pulledPending)
      : 0;
  const openPools = reconciliation.ok ? reconciliation.data.openPools ?? [] : [];

  return (
    <DetailPanel
      title={t(locale, "ops.printReconciliation")}
      description={t(locale, "ops.printPoolNavHint")}
    >
      {pulledPending > 0 ? (
        <div className="mb-4 space-y-2 text-sm leading-relaxed text-ink-soft" role="status">
          <PrintReconciliationLiveRefresh locale={locale} active />
          <p>{t(locale, "inventory.pulledHint")}</p>
          <PrintPoolPullCountdown
            locale={locale}
            expiresAt={
              reconciliation.ok ? reconciliation.data.pendingPullExpiresAt : undefined
            }
            ttlSeconds={
              reconciliation.ok ? reconciliation.data.pullTtlSeconds : undefined
            }
          />
        </div>
      ) : null}
      <p className="mb-4 text-sm leading-relaxed text-ink-soft">
        {t(locale, "ops.lineProfileGateHint")}
      </p>
      <p className="mb-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {organizationId ? (
          <Link
            href={inventoryListHref("stamps", {
              organizationId,
              batchId: stampBatchId,
            })}
            className="ui-link"
          >
            {t(locale, "ops.batchInventoryLink")}
          </Link>
        ) : null}
        <Link href="/devices" className="ui-link">
          {t(locale, "ops.factoryMonitorLink")}
        </Link>
        {productionLineId ? (
          <Link href={`/operations/${productionLineId}`} className="ui-link">
            {t(locale, "ops.factoryPrintConsole")}
          </Link>
        ) : null}
      </p>
      {reconciliation.ok ? (
        <ReconciliationFacts locale={locale} data={reconciliation.data} />
      ) : reconciliation.error.status === 404 ? (
        <p className="text-sm text-ink-soft">{t(locale, "ops.noMarksYet")}</p>
      ) : (
        <SectionFailure locale={locale} error={reconciliation.error} />
      )}
      {canManagePools ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <MutationForm
            action={openPrintPoolAction.bind(null, stampBatchId)}
            locale={locale}
            className="grid gap-3"
          >
            {productionLineId ? (
              <input type="hidden" name="productionLineId" value={productionLineId} />
            ) : (
              <Field label={t(locale, "ops.productionLineId")}>
                <input className="field font-mono" name="productionLineId" />
              </Field>
            )}
            <Field label={t(locale, "ops.poolQuantity")}>
              <input className="field" name="quantity" type="number" min={1} step={1} />
            </Field>
            <SubmitButton locale={locale}>{t(locale, "ops.openPool")}</SubmitButton>
          </MutationForm>
          <MutationForm action={closePrintPoolAction} locale={locale} className="grid gap-3">
            <input type="hidden" name="stampBatchId" value={stampBatchId} />
            <PoolIdField locale={locale} openPools={openPools} />
            <SubmitButton locale={locale} variant="ghost">
              {t(locale, "ops.closePool")}
            </SubmitButton>
          </MutationForm>
          <MutationForm action={movePrintRemainderAction} locale={locale} className="grid gap-3">
            <input type="hidden" name="stampBatchId" value={stampBatchId} />
            <PoolIdField locale={locale} openPools={openPools} />
            <Field label={t(locale, "ops.productionLineId")}>
              <input
                className="field font-mono"
                name="productionLineId"
                required
                defaultValue={productionLineId ?? ""}
              />
            </Field>
            <SubmitButton locale={locale} variant="ghost">
              {t(locale, "ops.moveRemainder")}
            </SubmitButton>
          </MutationForm>
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-soft">{t(locale, "ops.printPoolReadOnly")}</p>
      )}
    </DetailPanel>
  );
}

function PoolIdField({
  locale,
  openPools,
}: {
  locale: Locale;
  openPools: Array<{ id: string; productionLineId?: string; status?: string }>;
}) {
  return (
    <Field label={t(locale, "ops.poolId")}>
      {openPools.length ? (
        <select className="field font-mono" name="poolId" required defaultValue={openPools[0]?.id}>
          {openPools.map((pool) => (
            <option key={pool.id} value={pool.id}>
              {pool.id.slice(0, 8)}
              {pool.productionLineId ? ` · ${pool.productionLineId.slice(0, 8)}` : ""}
              {pool.status ? ` · ${pool.status}` : ""}
            </option>
          ))}
        </select>
      ) : (
        <input className="field font-mono" name="poolId" required autoComplete="off" />
      )}
    </Field>
  );
}

function ReconciliationFacts({
  locale,
  data,
}: {
  locale: Locale;
  data: PrintReconciliation;
}) {
  const accepted = data.acceptedByClass
    ? Object.entries(data.acceptedByClass)
        .map(([key, value]) => `${key} ${value}`)
        .join(" · ")
    : "—";
  return (
    <dl className="grid gap-2 text-sm sm:grid-cols-2">
      <div>
        <dt className="text-ink-soft">{t(locale, "ops.inPool")}</dt>
        <dd>{metric(data.inPool)}</dd>
      </div>
      <div>
        <dt className="text-ink-soft">{t(locale, "ops.pulledPending")}</dt>
        <dd>{metric(data.pulledPending)}</dd>
      </div>
      <div>
        <dt className="text-ink-soft">{t(locale, "ops.accepted")}</dt>
        <dd>{accepted}</dd>
      </div>
      <div>
        <dt className="text-ink-soft">{t(locale, "ops.rejected")}</dt>
        <dd>{metric(data.rejected)}</dd>
      </div>
      <div>
        <dt className="text-ink-soft">{t(locale, "ops.leftover")}</dt>
        <dd>{metric(data.leftover)}</dd>
      </div>
      {data.perDevicePulls?.length ? (
        <div className="sm:col-span-2">
          <dt className="text-ink-soft">{t(locale, "ops.perDevicePulls")}</dt>
          <dd className="mt-1 font-mono text-xs">
            {data.perDevicePulls
              .map(
                (row) =>
                  `${row.deviceCode ?? row.deviceId ?? "—"}: ${row.pulls ?? 0}`,
              )
              .join(" · ")}
          </dd>
        </div>
      ) : null}
    </dl>
  );
}
