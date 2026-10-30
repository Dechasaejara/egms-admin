import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import Link from "next/link";
import { getStampByUid } from "@/lib/api/stamps";
import { getStampMark, listUidBatchMarksPage } from "@/lib/api/dotcode";
import { getUidBatch } from "@/lib/api/uid";
import type { StampMark } from "@/lib/api/types";
import { DotCodePreview } from "@/components/stamps/DotCodePreview";
import { Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canReadStamps, canReadUid } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

const STAMP_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function pageHref(job: string, stamp: string, markPage: number) {
  const params = new URLSearchParams();
  if (job) params.set("job", job);
  if (stamp) params.set("stamp", stamp);
  if (markPage > 1) params.set("markPage", String(markPage));
  const query = params.toString();
  return query ? `/stamps/dot-code?${query}` : "/stamps/dot-code";
}

async function loadMark(token: string, stamp: string): Promise<StampMark> {
  if (STAMP_ID.test(stamp)) return getStampMark(token, stamp);
  const row = await getStampByUid(token, stamp);
  return getStampMark(token, row.id);
}

export default async function DotCodePage({
  searchParams,
}: {
  searchParams: Promise<{ stamp?: string; job?: string; markPage?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  const canStamp = canReadStamps(user);
  const canJob = canReadUid(user);
  if (!canStamp && !canJob) return <ForbiddenState locale={locale} />;

  const params = await searchParams;
  const stamp = params.stamp?.trim() ?? "";
  const job = params.job?.trim() ?? "";
  const markPage = Math.max(1, Number(params.markPage) || 1);

  const mark = stamp && canStamp ? await query((token) => loadMark(token, stamp)) : null;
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
        <form action="/stamps/dot-code" className="grid gap-4 sm:grid-cols-2">
          {canStamp ? (
            <Field label={t(locale, "ops.dotCodeStamp")}>
              <input className="field font-mono" name="stamp" defaultValue={stamp} autoComplete="off" />
            </Field>
          ) : null}
          {canJob ? (
            <Field label={t(locale, "ops.dotCodeJob")}>
              <input className="field font-mono" name="job" defaultValue={job} autoComplete="off" />
            </Field>
          ) : null}
          <div className="sm:col-span-2">
            <button className="btn btn-primary w-full sm:w-fit" type="submit">
              {t(locale, "ops.dotCodeLoad")}
            </button>
          </div>
        </form>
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
                      href={pageHref(job, row.uid, markPage)}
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
                  <Link className="btn btn-ghost" href={pageHref(job, stamp, markPage - 1)}>
                    {t(locale, "grid.previousPage")}
                  </Link>
                ) : null}
                {marks.data.pageInfo.hasNextPage ? (
                  <Link className="btn btn-ghost" href={pageHref(job, stamp, markPage + 1)}>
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
