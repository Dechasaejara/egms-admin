import Link from "next/link";
import { getStampBatch } from "@/lib/api/stamps";
import { getUidBatch, getUidPolicy } from "@/lib/api/uid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSection } from "@/components/ui/PageSection";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canReadUid } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatDate, formatQty } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";

export default async function UidBatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canReadUid(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const { id } = await params;
  const batch = await queryRecord((token) => getUidBatch(token, id));
  if (!batch.ok) {
    return <PageFailure locale={locale} error={batch.error} />;
  }

  const [stampBatch, policy] = await Promise.all([
    batch.data.stampBatchId
      ? queryRecord((token) => getStampBatch(token, batch.data.stampBatchId!))
      : Promise.resolve({ ok: false as const, error: { message: "" } }),
    batch.data.serializationRuleId
      ? queryRecord((token) => getUidPolicy(token, batch.data.serializationRuleId!))
      : Promise.resolve({ ok: false as const, error: { message: "" } }),
  ]);

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "uid.batchTitle")}
        status={batch.data.status}
        meta={
          <span className="font-mono">
            {batch.data.id}
            {batch.data.createdAt
              ? ` · ${t(locale, "common.created")} ${formatDate(batch.data.createdAt, locale)}`
              : ""}
          </span>
        }
      />

      <PageSection title={t(locale, "uid.batchDetails")}>
        <dl className="uid-policy-meta">
          <div>
            <dt className="label">{t(locale, "common.quantity")}</dt>
            <dd className="text-sm text-ink">{formatQty(batch.data.quantity, locale)}</dd>
          </div>
          <div>
            <dt className="label">{t(locale, "common.status")}</dt>
            <dd>
              <StatusBadge status={batch.data.status} locale={locale} />
            </dd>
          </div>
          {batch.data.stampBatchId ? (
            <div>
              <dt className="label">{t(locale, "common.batch")}</dt>
              <dd className="font-mono text-sm text-ink">
                {stampBatch.ok
                  ? stampBatch.data.batchNumber ?? stampBatch.data.id
                  : batch.data.stampBatchId}
              </dd>
            </div>
          ) : null}
          {batch.data.serializationRuleId ? (
            <div>
              <dt className="label">{t(locale, "common.policy")}</dt>
              <dd className="text-sm text-ink">
                {policy.ok ? (
                  <Link href={`/uid-policies/${policy.data.id}`} className="text-brand">
                    {policy.data.code}
                  </Link>
                ) : (
                  <span className="font-mono">{batch.data.serializationRuleId}</span>
                )}
              </dd>
            </div>
          ) : null}
        </dl>
      </PageSection>

      {stampBatch.ok && stampBatch.data.stampOrderId ? (
        <PageSection title={t(locale, "stamps.order")}>
          <Link href={`/stamps/${stampBatch.data.stampOrderId}`} className="text-brand">
            {stampBatch.data.batchNumber ?? stampBatch.data.stampOrderId}
          </Link>
        </PageSection>
      ) : null}

      <PageSection>
        <p className="text-sm text-ink-soft">{t(locale, "uid.batchNextStep")}</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Link href="/uid-batches" className="btn btn-ghost">
            {t(locale, "uid.batchesTitle")}
          </Link>
          <Link href="/inventory" className="btn btn-primary">
            {t(locale, "nav.inventory")}
          </Link>
        </div>
      </PageSection>
    </>
  );
}
