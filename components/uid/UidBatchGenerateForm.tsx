import Link from "next/link";
import { generateUidBatchAction } from "@/lib/actions/uid";
import type { UidPolicy } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import { remainingIssueQty } from "@/lib/workflow";

function matchingPolicies(batch: IssuableStampBatch, policies: UidPolicy[]) {
  return policies.filter(
    (policy) =>
      !policy.organizationId || policy.organizationId === batch.organizationId,
  );
}

export function UidBatchGenerateForm({
  locale,
  batch,
  policies,
  defaultPolicyId = "",
}: {
  locale: Locale;
  batch: IssuableStampBatch;
  policies: UidPolicy[];
  defaultPolicyId?: string;
}) {
  const remaining = remainingIssueQty(batch);
  if (remaining <= 0) return null;

  const options = matchingPolicies(batch, policies);
  const selectedPolicy =
    defaultPolicyId && options.some((policy) => policy.id === defaultPolicyId)
      ? defaultPolicyId
      : "";

  return (
    <MutationForm
      action={generateUidBatchAction}
      locale={locale}
      className="page-form-grid mt-3"
      successMessage={t(locale, "uid.generateStarted")}
    >
      <input type="hidden" name="stampBatchId" value={batch.id} />
      <Field label={t(locale, "common.quantityCap")}>
        <input
          className="field"
          name="quantity"
          type="number"
          min={1}
          max={5000}
          defaultValue={Math.min(remaining, 5000)}
          required
        />
      </Field>
      <DropdownField
        label={t(locale, "common.policy")}
        locale={locale}
        name="serializationRuleId"
        defaultValue={selectedPolicy}
        searchable={false}
        placeholder={t(locale, "common.autoPolicy")}
        options={options.map((policy) => ({
          value: policy.id,
          label: policy.code,
        }))}
      />
      <SubmitButton locale={locale} className="page-form-grid-span-2 sm:w-fit">
        {t(locale, "common.generate")}
      </SubmitButton>
    </MutationForm>
  );
}

export function UidBatchCard({
  locale,
  batch,
  policies,
  defaultPolicyId,
  canGenerate,
}: {
  locale: Locale;
  batch: IssuableStampBatch;
  policies: UidPolicy[];
  defaultPolicyId?: string;
  canGenerate: boolean;
}) {
  const remaining = remainingIssueQty(batch);

  return (
    <li className="uid-batch-card border-b border-hairline pb-4 last:border-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-sm font-medium">
            {batch.batchNumber ?? batch.id.slice(0, 8)}
          </p>
          {batch.orderNumber || batch.stampOrderId ? (
            <p className="mt-1 text-xs text-ink-soft">
              {batch.orderNumber ? (
                <span>{batch.orderNumber}</span>
              ) : null}
              {batch.stampOrderId ? (
                <>
                  {batch.orderNumber ? " · " : null}
                  <Link href={`/stamps/${batch.stampOrderId}`} className="text-brand">
                    {t(locale, "uid.viewOrder")}
                  </Link>
                </>
              ) : null}
            </p>
          ) : null}
        </div>
        <StatusBadge status={batch.status} locale={locale} />
      </div>
      <dl className="uid-batch-meta mt-2 grid gap-1 text-xs text-muted sm:grid-cols-2">
        <div>
          <dt className="inline">{t(locale, "common.batch")}: </dt>
          <dd className="inline font-mono">{formatQty(batch.quantity, locale)}</dd>
        </div>
        <div>
          <dt className="inline">{t(locale, "common.issuedQty")}: </dt>
          <dd className="inline font-mono">{formatQty(batch.issuedQuantity, locale)}</dd>
        </div>
        <div>
          <dt className="inline">{t(locale, "common.remaining")}: </dt>
          <dd className="inline font-mono">{formatQty(remaining, locale)}</dd>
        </div>
        {batch.organizationId ? (
          <div>
            <dt className="inline">{t(locale, "common.organization")}: </dt>
            <dd className="inline font-mono">{batch.organizationId.slice(0, 8)}</dd>
          </div>
        ) : null}
      </dl>
      {canGenerate ? (
        <UidBatchGenerateForm
          locale={locale}
          batch={batch}
          policies={policies}
          defaultPolicyId={defaultPolicyId}
        />
      ) : null}
    </li>
  );
}
