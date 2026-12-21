import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import Link from "next/link";
import { listUidBatchMarksPage } from "@/lib/api/dotcode";
import { loadStampMarkForDotCode, normalizeDotCodeStampInput } from "@/lib/dotcode-load";
import { getUidBatch } from "@/lib/api/uid";
import { DotCodeLoadForm } from "@/components/stamps/DotCodeLoadForm";
import { DotCodePreview } from "@/components/stamps/DotCodePreview";
import { dotCodePageHref } from "@/lib/dot-code-nav";
import { ButtonLink } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canReadStamps, canReadUid } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function DotCodePage({
  searchParams,
}: {
  searchParams: Promise<{ stamp?: string; job?: string; markPage?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      const canStamp = canReadStamps(user);
  const canJob = canReadUid(user);
  if (!canStamp && !canJob) return <ForbiddenState locale={locale} />;

    const stamp = normalizeDotCodeStampInput(params.stamp ?? "");
  const job = params.job?.trim() ?? "";
  const markPage = Math.max(1, Number(params.markPage) || 1);

  const mark =
    stamp && canStamp
      ? await query((token) => loadStampMarkForDotCode(token, stamp, job || undefined))
      : null;
  const batch = job && canJob ? await query((token) => getUidBatch(token, job)) : null;
  const status = batch?.ok ? (batch.data.status ?? "").toUpperCase() : "";
  const signing = status === "QUEUED" || status === "RESERVED";
  const failed = status === "FAILED";
  const marks =
    job && canJob && batch?.ok && !signing && !failed
      ? await query((token) => listUidBatchMarksPage(token, job, markPage))
      : null;

  if (mark && !mark.ok && mark.error.status >= 500) {
    return <PageFailure locale={locale} error={mark.error} />;
  }
  if (batch && !batch.ok && batch.error.status >= 500) {
    return <PageFailure locale={locale} error={batch.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.dotCodeTitle")}
        description={t(locale, "ops.dotCodeBody")}
      />
      <PageListShell>
      <DetailPanel title={t(locale, "ops.dotCodeLoad")}>
        <DotCodeLoadForm
          locale={locale}
          stamp={stamp}
          job={job}
          canStamp={canStamp}
          canJob={canJob}
        />
      </DetailPanel>

      {mark && !mark.ok ? <SectionFailure locale={locale} error={mark.error} /> : null}
      {mark?.ok ? (
        <DetailPanel title={t(locale, "ops.dotCodeGrid")}>
          <DotCodePreview locale={locale} mark={mark.data} />
        </DetailPanel>
      ) : null}

      {batch && !batch.ok ? <SectionFailure locale={locale} error={batch.error} /> : null}
      {batch?.ok ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="ui-section-title">{t(locale, "ops.printMarks")}</h2>
            <StatusBadge status={batch.data.status} locale={locale} />
          </div>
          {signing ? (
            <p className="text-sm text-ink-soft">{t(locale, "ops.signingMarks")}</p>
          ) : null}
          {failed ? (
            <p className="text-sm text-bad">
              {batch.data.failureReason || t(locale, "ops.marksFailed")}
            </p>
          ) : null}
          {marks && !marks.ok ? <SectionFailure locale={locale} error={marks.error} /> : null}
          {marks?.ok ? (
            <>
              <DataGrid
                locale={locale}
                features={{ ...LIST_GRID_FEATURES, edit: false }}
                rowIds={marks.data.data.map((row, index) => row.uid ?? `mark-${index}`)}
                columns={[
                  t(locale, "common.uid"),
                  t(locale, "ops.dotCodePitch"),
                  t(locale, "common.actions"),
                ]}
                empty={t(locale, "ops.noMarksYet")}
                rows={marks.data.data.map((row) => [
                  <span key={`${row.uid}-uid`} className="font-mono">
                    {row.uid ?? "—"}
                  </span>,
                  row.pitchMm != null ? String(row.pitchMm) : "—",
                  row.uid ? (
                    <Link
                      key={`${row.uid}-open`}
                      className="ui-link"
                      href={dotCodePageHref({ job, stamp: row.uid, markPage })}
                    >
                      {t(locale, "ops.dotCodeLoad")}
                    </Link>
                  ) : (
                    "—"
                  ),
                ])}
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {markPage > 1 ? (
                  <Link className="btn btn-ghost" href={dotCodePageHref({ job, stamp, markPage: markPage - 1 })}>
                    {t(locale, "grid.previousPage")}
                  </Link>
                ) : null}
                {marks.data.pageInfo.hasNextPage ? (
                  <Link className="btn btn-ghost" href={dotCodePageHref({ job, stamp, markPage: markPage + 1 })}>
                    {t(locale, "grid.nextPage")}
                  </Link>
                ) : null}
              </div>
            </>
          ) : null}
        </>
      ) : null}
      </PageListShell>
    </>
  );
}
