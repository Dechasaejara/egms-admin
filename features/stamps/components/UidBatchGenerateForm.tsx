import Link from "next/link";
import { generateUidBatchAction } from "@/lib/actions/uid";
import type { DotcodeStatus, UidPolicy } from "@/lib/api/types";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import { stampOrderPath } from "@/lib/stamp-nav";
import {
  matchingUidPolicies,
  pickUidPolicy,
  uidPolicyOptionLabel,
} from "@/lib/uid-policy";
import { remainingIssueQty } from "@/features/workflows/workflow";
import { loadMaxIssueQuantity } from "@/features/stamps/lib/stamp-issue-cap";
import { getDotcodeStatus } from "@/lib/api/dotcode";
import { query } from "@/lib/query";
import { UidIssueQuantityField } from "@/features/stamps/components/UidIssueQuantityField";
import { dotcodeIssuanceMode, isDotcodeIssuanceEnabled } from "@/lib/dotcode-issuance";

function DotcodeIssuanceNotice({
  locale,
  status,
}: {
  locale: Locale;
  status: DotcodeStatus;
}) {
  const mode = dotcodeIssuanceMode(status) || "off";
  const nodeEnv = status.nodeEnv ?? "—";

  return (
    <div className="ui-alert page-form-grid-span-2" role="alert">
      <p>{t(locale, "ops.issuanceDisabledHint", { mode, nodeEnv })}</p>
      <p className="mt-2">
        <Link href="/issuance" className="ui-link">
          {t(locale, "ops.issuanceStatusLink")}
        </Link>
      </p>
    </div>
  );
}


export async function UidBatchGenerateForm({
  locale,
  batch,
  policies,
  defaultPolicyId = "",
  returnPath,
}: {
  locale: Locale;
  batch: IssuableStampBatch;
  policies: UidPolicy[];
  defaultPolicyId?: string;
  returnPath?: string;
}) {
  const remaining = remainingIssueQty(batch);
  if (remaining <= 0 || !batch.id) return null;

  const activePolicies = policies.filter(
    (policy) => (policy.status ?? "").toUpperCase() === "ACTIVE",
  );
  const options = matchingUidPolicies(batch, activePolicies);
  const autoPolicy = pickUidPolicy(options);
  const selectedPolicy =
    defaultPolicyId && options.some((policy) => policy.id === defaultPolicyId)
      ? defaultPolicyId
      : (autoPolicy?.id ?? "");
  const maxIssueQuantity = await loadMaxIssueQuantity();
  const dotcode = await query((token) => getDotcodeStatus(token));
  const syncCap = dotcode.ok ? dotcode.data.syncGenerateCap : undefined;
  const issuanceReady =
    dotcode.ok && isDotcodeIssuanceEnabled(dotcode.data);
  const picked = options.find((policy) => policy.id === selectedPolicy);
  const usesFacilityCode = picked?.components?.some(
    (component) => component.type === "FACILITY_CODE",
  );

  return (
    <MutationForm
      action={generateUidBatchAction}
      locale={locale}
      className="page-form-grid mt-3"
      successMessage={t(locale, "uid.generateComplete")}
      refreshOnSettle
    >
      <input type="hidden" name="stampBatchId" value={batch.id} />
      {returnPath ? <input type="hidden" name="returnPath" value={returnPath} /> : null}
      <UidIssueQuantityField
        locale={locale}
        remaining={remaining}
        maxIssueQuantity={maxIssueQuantity}
      />
      <DropdownField
        label={t(locale, "common.policy")}
        locale={locale}
        name="serializationRuleId"
        defaultValue={selectedPolicy}
        required={options.length > 0}
        placeholder={t(locale, "common.autoPolicy")}
        options={options.map((policy) => ({
          value: policy.id,
          label: uidPolicyOptionLabel(locale, policy),
          searchText: [policy.code, policy.nameEn, policy.nameAm].filter(Boolean).join(" "),
        }))}
      />
      {activePolicies.length > 0 ? (
        <p className="page-form-grid-span-2 text-sm text-ink-soft">
          {t(locale, "uid.policyMatchSummary", {
            matched: options.length,
            total: activePolicies.length,
          })}
        </p>
      ) : (
        <p className="page-form-grid-span-2 text-sm text-ink-soft">
          {t(locale, "uid.noActivePolicies")}
        </p>
      )}
      {options.length === 0 ? (
        <p className="page-form-grid-span-2 text-sm text-bad">
          {t(locale, "uid.noMatchingPolicy")}
        </p>
      ) : null}
      {usesFacilityCode ? (
        <p className="page-form-grid-span-2 text-sm text-ink-soft">
          {t(locale, "uid.facilityCodePolicyHint")}
        </p>
      ) : null}
      {typeof syncCap === "number" ? (
        <p className="page-form-grid-span-2 text-sm text-ink-soft">
          {t(locale, "ops.syncCapHint", { cap: syncCap })}
        </p>
      ) : null}
      {options.length > 0 && options.length < activePolicies.length ? (
        <p className="page-form-grid-span-2 text-sm text-ink-soft">
          {t(locale, "uid.policyScopeHint")}
        </p>
      ) : null}
      {dotcode.ok && !issuanceReady ? (
        <DotcodeIssuanceNotice locale={locale} status={dotcode.data} />
      ) : null}
      {issuanceReady && options.length > 0 ? (
        <SubmitButton locale={locale} className="page-form-grid-span-2 sm:w-fit">
          {t(locale, "common.generate")}
        </SubmitButton>
      ) : null}
    </MutationForm>
  );
}

export function UidBatchCard({
  locale,
  batch,
  policies,
  defaultPolicyId,
  canGenerate,
  returnPath,
}: {
  locale: Locale;
  batch: IssuableStampBatch;
  policies: UidPolicy[];
  defaultPolicyId?: string;
  canGenerate: boolean;
  returnPath?: string;
}) {
  const remaining = remainingIssueQty(batch);
  if (!batch.id) return null;

  return (
    <li className="uid-batch-card border-b border-hairline pb-4 last:border-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-sm font-medium">
            {batch.batchNumber ?? batch.id.slice(0, 8)}
          </p>
          {batch.orderNumber || batch.stampOrderId ? (
            <p className="mt-1 text-xs text-ink-soft">
              {batch.orderNumber ? <span>{batch.orderNumber}</span> : null}
              {batch.stampOrderId ? (
                <>
                  {batch.orderNumber ? " · " : null}
                  <Link href={stampOrderPath(batch.stampOrderId)} className="ui-link">
                    {t(locale, "uid.viewOrder")}
                  </Link>
                </>
              ) : null}
            </p>
          ) : null}
        </div>
        <div className="page-header-status">
          <span className="page-header-status-label">{t(locale, "common.status")}</span>
          <StatusBadge status={batch.status} locale={locale} />
        </div>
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
        {batch.productId ? (
          <div>
            <dt className="inline">{t(locale, "common.product")}: </dt>
            <dd className="inline font-mono">{batch.productId.slice(0, 8)}</dd>
          </div>
        ) : null}
        {batch.markingTypeId ? (
          <div>
            <dt className="inline">{t(locale, "common.markingType")}: </dt>
            <dd className="inline font-mono">{batch.markingTypeId.slice(0, 8)}</dd>
          </div>
        ) : null}
      </dl>
      {canGenerate ? (
        <UidBatchGenerateForm
          locale={locale}
          batch={batch}
          policies={policies}
          defaultPolicyId={defaultPolicyId}
          returnPath={returnPath}
        />
      ) : null}
    </li>
  );
}
