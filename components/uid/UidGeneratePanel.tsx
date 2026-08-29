import { generateUidBatchAction } from "@/lib/actions/uid";
import { listAllIssuableStampBatches } from "@/lib/platform-lists";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatQty } from "@/lib/format";
import { query } from "@/lib/query";
import { remainingIssueQty } from "@/lib/workflow";
import { t, type Locale } from "@/lib/i18n";

export async function UidGeneratePanel({
  locale,
  policyId,
  embedded = false,
}: {
  locale: Locale;
  policyId: string;
  embedded?: boolean;
}) {
  const batches = await query((token) => listAllIssuableStampBatches(token));

  if (!batches.ok) {
    return <SectionFailure locale={locale} error={batches.error} />;
  }

  const shellClass = embedded
    ? "uid-generate-panel space-y-4"
    : "card space-y-4 p-5 sm:p-6";

  return (
    <section className={shellClass}>
      <div>
        {!embedded ? (
          <h2 className="font-semibold text-ink">{t(locale, "uid.generateTitle")}</h2>
        ) : null}
        <p className={`text-sm text-ink-soft ${embedded ? "" : "mt-1"}`}>
          {t(locale, "stamps.generateHint")}
        </p>
      </div>
      {batches.data.length === 0 ? (
        <p className="text-sm text-ink-soft">{t(locale, "uid.generateEmpty")}</p>
      ) : (
        <ul className="space-y-4">
          {batches.data.map((batch) => {
            const remaining = remainingIssueQty(batch);
            return (
              <li key={batch.id} className="border-b border-hairline pb-4 last:border-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-sm">
                    {batch.batchNumber ?? batch.id.slice(0, 8)}
                  </span>
                  <StatusBadge status={batch.status} locale={locale} />
                </div>
                <p className="mt-1 text-xs text-muted">
                  {t(locale, "common.remaining")} {formatQty(remaining, locale)}
                </p>
                <MutationForm
                  action={generateUidBatchAction}
                  locale={locale}
                  className="mt-3 page-form-grid"
                >
                  <input type="hidden" name="stampBatchId" value={batch.id} />
                  <input type="hidden" name="serializationRuleId" value={policyId} />
                  <Field label={t(locale, "common.quantityCap")}>
                    <input
                      className="field"
                      name="quantity"
                      type="number"
                      min={1}
                      max={5000}
                      defaultValue={Math.min(remaining, 5000)}
                    />
                  </Field>
                  <SubmitButton locale={locale} className="btn btn-primary sm:col-span-2 sm:w-fit">
                    {t(locale, "common.generate")}
                  </SubmitButton>
                </MutationForm>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
