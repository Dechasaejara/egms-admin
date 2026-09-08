import Link from "next/link";
import { listOrganizations } from "@/lib/api/organizations";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canCreateUid, canReadUid } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatQty } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { listAllStampBatchesForUid } from "@/lib/platform-lists";
import { query } from "@/lib/query";
import { stampBatchListHref } from "@/lib/stamp-order";
import { stampBatchPath, stampOrderPath } from "@/lib/stamp-nav";
import { remainingIssueQty } from "@/lib/workflow";

export default async function StampBatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const { organizationId } = await searchParams;
  const { user } = await requireSession();
  if (!canReadUid(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const [batches, organizations] = await Promise.all([
    query((token) => listAllStampBatchesForUid(token, organizationId)),
    query((token) => listOrganizations(token)),
  ]);
  if (!batches.ok) {
    return <PageFailure locale={locale} error={batches.error} />;
  }

  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );
  const canGenerate = canCreateUid(user);

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "uid.batchesTitle")}
        description={t(locale, "uid.batchesBody")}
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationId ?? ""}
              includeAll
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />

      <div className="detail-list-shell">
        <DataGrid
          locale={locale}
          features={{ filters: true, edit: true }}
          exportFilename="egms-stamp-batches"
          caption={t(locale, "nav.issueUids")}
          rowIds={batches.data.map((batch) => batch.id)}
          viewHref="/stamps/batches/{id}"
          editHref="/stamps/batches/{id}"
          searchValues={batches.data.map((batch) =>
            [
              batch.batchNumber,
              batch.id,
              batch.orderNumber,
              batch.stampOrderId,
              batch.status,
              batch.organizationId,
            ]
              .filter(Boolean)
              .join(" "),
          )}
          columns={[
            t(locale, "common.batch"),
            t(locale, "stamps.order"),
            t(locale, "common.organization"),
            t(locale, "common.quantity"),
            t(locale, "common.issuedQty"),
            t(locale, "common.remaining"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "uid.batchesEmpty")}
          rows={batches.data.map((batch) => {
            const remaining = remainingIssueQty(batch);
            const org = batch.organizationId
              ? orgById.get(batch.organizationId)
              : undefined;
            return [
              batch.stampOrderId ? (
                <Link
                  key={`${batch.id}-b`}
                  href={stampBatchListHref(batch)}
                  className="page-crumb-link font-mono font-medium"
                >
                  {batch.batchNumber ?? batch.id.slice(0, 8)}
                </Link>
              ) : (
                <span key={`${batch.id}-b`} className="font-mono font-medium">
                  {batch.batchNumber ?? batch.id.slice(0, 8)}
                </span>
              ),
              batch.stampOrderId ? (
                <Link key={`${batch.id}-o`} href={stampOrderPath(batch.stampOrderId)} className="text-brand">
                  {batch.orderNumber ?? batch.stampOrderId.slice(0, 8)}
                </Link>
              ) : (
                "—"
              ),
              org ? (
                <span key={`${batch.id}-org`} className="text-sm">
                  {org.legalNameEn}
                </span>
              ) : (
                batch.organizationId?.slice(0, 8) ?? "—"
              ),
              formatQty(batch.quantity, locale),
              formatQty(batch.issuedQuantity, locale),
              formatQty(remaining, locale),
              <StatusBadge key={`${batch.id}-s`} status={batch.status} locale={locale} />,
            ];
          })}
        />
      </div>

      {!canGenerate ? null : (
        <p className="text-sm text-ink-soft">{t(locale, "uid.batchesGenerateHint")}</p>
      )}
    </>
  );
}
