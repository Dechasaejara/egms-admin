import "server-only";

import Link from "next/link";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import type { AuthUser } from "@/lib/api/types";
import { canReadStamps, canReadUid } from "@/lib/auth/permissions";
import { getUidBatchForFeature, listUidBatchMarksPage } from "@/features/stamps/api";
import { parseDotCodeUrlQuery } from "@/features/stamps/list-query";
import { loadStampMarkForDotCode, normalizeDotCodeStampInput } from "@/features/stamps/lib/dotcode-load";
import { DotCodeLoadForm } from "@/features/stamps/components/DotCodeLoadForm";
import { dotCodePageHref } from "@/features/stamps/lib/dot-code-nav";
import { DataGrid } from "@/components/ui/DataGrid";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { t, type Locale } from "@/lib/i18n";
import { query } from "@/lib/query";

import { Button } from "@dechasaejara/react";
import { decodeDotGrid, dotCodeSvg } from "@/features/stamps/lib/dotcode-grid";
import { formatDateTime } from "@/lib/format";
import type { StampMark } from "@/lib/api/types";

const GRID = 32;

function printableSvg(mark: StampMark, cells: boolean[]) {
  const official = mark.svg?.trim();
  if (official?.startsWith("<svg") && !/<script|on\w+=/i.test(official)) return official;
  return dotCodeSvg(cells, mark.pitchMm);
}

function DotCodePreview({
  locale,
  mark,
}: {
  locale: Locale;
  mark: StampMark;
}) {
  const bits = mark.dotBitsBase64?.trim() ?? "";
  const payload = mark.qrPayload?.trim() ?? "";
  if (!bits && !payload) {
    return <p className="text-sm text-ink-soft">{t(locale, "ops.dotCodeHidden")}</p>;
  }
  const cells = bits ? decodeDotGrid(bits) : null;
  const pitch = mark.pitchMm && mark.pitchMm > 0 ? mark.pitchMm : 0.25;
  const sizeMm = (GRID * pitch).toFixed(2);
  const download = cells
    ? `data:image/svg+xml,${encodeURIComponent(printableSvg(mark, cells))}`
    : null;

  return (
    <div className="grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div>
        {cells ? (
          <div className="dot-code-sheet" aria-hidden>
            <svg viewBox={`0 0 ${GRID} ${GRID}`}>
              {cells.map((on, index) =>
                on ? (
                  <circle
                    key={index}
                    cx={(index % GRID) + 0.5}
                    cy={Math.floor(index / GRID) + 0.5}
                    r={0.42}
                  />
                ) : null,
              )}
            </svg>
          </div>
        ) : (
          <p className="text-sm text-ink-soft">{t(locale, "ops.dotCodeBadBits")}</p>
        )}
        <p className="mt-2 text-sm text-ink-soft">
          {t(locale, "ops.dotCodeSize", { pitch: String(pitch), size: sizeMm })}
        </p>
        {download ? (
          <Button variant="secondary" className="mt-3" asChild>
            <a
              href={download}
              download={`${mark.uid || mark.stampId || "dot-code"}.svg`}
            >
              {t(locale, "ops.dotCodeDownload")}
            </a>
          </Button>
        ) : null}
      </div>
      <dl className="grid gap-3 text-sm">
        <div>
          <dt className="text-ink-soft">{t(locale, "ops.dotCodeProfile")}</dt>
          <dd className="font-mono">{mark.profile || "EGMS-DOT-1.1"}</dd>
        </div>
        <div>
          <dt className="text-ink-soft">{t(locale, "common.uid")}</dt>
          <dd className="font-mono break-all">{mark.uid || "—"}</dd>
        </div>
        <div>
          <dt className="text-ink-soft">{t(locale, "ops.dotCodeGenerated")}</dt>
          <dd>{mark.generatedAt ? formatDateTime(mark.generatedAt, locale) : "—"}</dd>
        </div>
        <div>
          <dt className="text-ink-soft">{t(locale, "ops.dotCodeQr")}</dt>
          <dd className="font-mono break-all">{payload || "—"}</dd>
        </div>
      </dl>
    </div>
  );
}

export async function DotCodePage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const canStamp = canReadStamps(actor);
  const canJob = canReadUid(actor);
  if (!canStamp && !canJob) return <ForbiddenState locale={locale} />;

  const urlQuery = parseDotCodeUrlQuery(params);
  const stamp = normalizeDotCodeStampInput(urlQuery.stamp ?? "");
  const job = urlQuery.job ?? "";
  const markPage = urlQuery.markPage;

  const mark =
    stamp && canStamp
      ? await query((token) => loadStampMarkForDotCode(token, stamp, job || undefined))
      : null;
  const batch = job && canJob ? await query((token) => getUidBatchForFeature(token, job)) : null;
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
            {marks && !marks.ok ? (
              <SectionFailure locale={locale} error={marks.error} />
            ) : null}
            {marks?.ok ? (
              <>
                <DataGrid
                  locale={locale}
                  features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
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
                    <Link
                      className="btn btn-ghost"
                      href={dotCodePageHref({ job, stamp, markPage: markPage - 1 })}
                    >
                      {t(locale, "grid.previousPage")}
                    </Link>
                  ) : null}
                  {marks.data.pageInfo.hasNextPage ? (
                    <Link
                      className="btn btn-ghost"
                      href={dotCodePageHref({ job, stamp, markPage: markPage + 1 })}
                    >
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
