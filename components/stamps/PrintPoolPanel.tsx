import {
  closePrintPoolAction,
  movePrintRemainderAction,
  openPrintPoolAction,
} from "@/lib/actions/operations";
import { getPrintReconciliation } from "@/lib/api/factory-print";
import type { PrintReconciliation } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import Link from "next/link";
import { SectionFailure } from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { query } from "@/lib/query";

function metric(value: number | string | undefined) {
  return value == null || value === "" ? "—" : String(value);
}

export async function PrintPoolPanel({
  locale,
  stampBatchId,
}: {
  locale: Locale;
  stampBatchId: string;
}) {
  const reconciliation = await query((token) =>
    getPrintReconciliation(token, stampBatchId),
  );

  const pulledPending =
    reconciliation.ok && reconciliation.data.pulledPending != null
      ? Number(reconciliation.data.pulledPending)
      : 0;

  return (
    <DetailPanel title={t(locale, "ops.printReconciliation")}>
      <p className="mb-4 text-sm leading-relaxed text-ink-soft">{t(locale, "ops.printPoolBody")}</p>
      {pulledPending > 0 ? (
        <p className="mb-4 text-sm leading-relaxed text-ink-soft" role="status">
          {t(locale, "inventory.pulledHint")}
        </p>
      ) : null}
      <p className="mb-4 text-sm">
        <Link href="/devices" className="ui-link">
          {t(locale, "ops.edgeMonitorLink")}
        </Link>
      </p>
      {reconciliation.ok ? (
        <ReconciliationFacts locale={locale} data={reconciliation.data} />
      ) : reconciliation.error.status === 404 ? (
        <p className="text-sm text-ink-soft">{t(locale, "ops.noMarksYet")}</p>
      ) : (
        <SectionFailure locale={locale} error={reconciliation.error} />
      )}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <MutationForm
          action={openPrintPoolAction.bind(null, stampBatchId)}
          locale={locale}
          className="grid gap-3"
        >
          <Field label={t(locale, "ops.productionLineId")}>
            <input className="field font-mono" name="productionLineId" />
          </Field>
          <Field label={t(locale, "ops.poolQuantity")}>
            <input className="field" name="quantity" type="number" min={1} step={1} />
          </Field>
          <SubmitButton locale={locale}>{t(locale, "ops.openPool")}</SubmitButton>
        </MutationForm>
        <MutationForm action={closePrintPoolAction} locale={locale} className="grid gap-3">
          <input type="hidden" name="stampBatchId" value={stampBatchId} />
          <Field label={t(locale, "ops.poolId")}>
            <input className="field font-mono" name="poolId" required />
          </Field>
          <SubmitButton locale={locale} variant="ghost">{t(locale, "ops.closePool")}</SubmitButton>
        </MutationForm>
        <MutationForm action={movePrintRemainderAction} locale={locale} className="grid gap-3">
          <Field label={t(locale, "ops.poolId")}>
            <input className="field font-mono" name="poolId" required />
          </Field>
          <Field label={t(locale, "ops.productionLineId")}>
            <input className="field font-mono" name="productionLineId" required />
          </Field>
          <SubmitButton locale={locale} variant="ghost">{t(locale, "ops.moveRemainder")}</SubmitButton>
        </MutationForm>
      </div>
    </DetailPanel>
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
    </dl>
  );
}
