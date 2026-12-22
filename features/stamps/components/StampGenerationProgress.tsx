"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { ChunkProgressSegment, ChunkProgressSummary } from "@/features/stamps/lib/stamp-chunk-progress";
import { formatQty } from "@/lib/format";
import { statusLabel, t, type Locale } from "@/lib/i18n";

const POLL_MS = 3000;

/** Documented job/batch progress refresh — explicit stamp generation UIs only. */
export function StampGenerationPoller({
  locale,
  active,
  showMessage = true,
}: {
  locale: Locale;
  active: boolean;
  showMessage?: boolean;
}) {
  const router = useRouter();

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => router.refresh(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [active, router]);

  if (!active) return null;
  if (!showMessage) return null;
  return <p className="text-sm text-ink-soft">{t(locale, "stamps.generationPolling")}</p>;
}

const RING_RADIUS = 20;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function StampGenerationChunkProgress({
  locale,
  active,
  totalChunks,
  completedPercent,
  inFlightCount,
  summary,
  segments,
}: {
  locale: Locale;
  active: boolean;
  totalChunks: number;
  completedPercent: number;
  inFlightCount: number;
  summary: ChunkProgressSummary;
  segments: ChunkProgressSegment[];
}) {
  if (!segments.length || totalChunks <= 0) return null;

  const percentRounded = Math.round(completedPercent);
  const percentLabel = `${percentRounded}%`;
  const ringOffset =
    RING_CIRCUMFERENCE * (1 - Math.min(100, Math.max(0, completedPercent)) / 100);

  return (
    <div
      className={`page-header-generation-progress${active ? " is-live" : ""}`}
      role="group"
      aria-labelledby="stamp-gen-progress-label"
    >
      <ChunkProgressHeader locale={locale} active={active} totalChunks={totalChunks} />
      <div className="stamp-chunk-progress-body">
        <ChunkProgressRing
          locale={locale}
          active={active}
          percentRounded={percentRounded}
          percentLabel={percentLabel}
          ringOffset={ringOffset}
          completedPercent={completedPercent}
        />
        <div className="stamp-chunk-progress-detail">
          <ChunkProgressStats
            locale={locale}
            summary={summary}
            totalChunks={totalChunks}
            inFlightCount={inFlightCount}
          />
          <div
            className="stamp-chunk-progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percentRounded}
            aria-label={t(locale, "stamps.generationHeaderPercent", { percent: percentLabel })}
          >
            {segments.map((segment) => (
              <span
                key={segment.status}
                className="stamp-chunk-progress-segment"
                data-tone={segment.tone}
                style={{ flexGrow: segment.count, flexBasis: `${segment.percent}%` }}
                title={`${statusLabel(locale, segment.status)} ${formatQty(segment.count, locale)} (${segment.percent.toFixed(1)}%)`}
              />
            ))}
          </div>
          <ul className="stamp-chunk-progress-legend">
            {segments.map((segment) => (
              <li key={segment.status} className="stamp-chunk-progress-legend-item">
                <span className="stamp-chunk-progress-dot" data-tone={segment.tone} />
                <span className="stamp-chunk-progress-legend-label">
                  {statusLabel(locale, segment.status)}
                </span>
                <span className="stamp-chunk-progress-legend-count">
                  {formatQty(segment.count, locale)}
                </span>
                <span className="stamp-chunk-progress-legend-value">
                  {segment.percent >= 10
                    ? `${Math.round(segment.percent)}%`
                    : `${segment.percent.toFixed(1)}%`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <StampGenerationPoller locale={locale} active={active} showMessage={false} />
    </div>
  );
}

function ChunkProgressHeader({
  locale,
  active,
  totalChunks,
}: {
  locale: Locale;
  active: boolean;
  totalChunks: number;
}) {
  return (
    <div className="page-header-generation-progress-head">
      <div className="stamp-chunk-progress-head-title">
        <span id="stamp-gen-progress-label" className="page-header-fact-label">
          {t(locale, "stamps.generationHeaderLabel")}
        </span>
        {active ? (
          <span className="stamp-chunk-progress-live" aria-live="polite">
            <span className="stamp-chunk-progress-live-dot" aria-hidden />
            {t(locale, "stamps.generationHeaderLive")}
          </span>
        ) : null}
      </div>
      <span className="stamp-chunk-progress-total">
        {t(locale, "stamps.generationHeaderChunks", {
          count: formatQty(totalChunks, locale),
        })}
      </span>
    </div>
  );
}

function ChunkProgressRing({
  locale,
  active,
  percentRounded,
  percentLabel,
  ringOffset,
  completedPercent,
}: {
  locale: Locale;
  active: boolean;
  percentRounded: number;
  percentLabel: string;
  ringOffset: number;
  completedPercent: number;
}) {
  return (
    <div
      className="stamp-chunk-progress-ring"
      aria-hidden={false}
      role="img"
      aria-label={t(locale, "stamps.generationHeaderPercent", { percent: percentLabel })}
    >
      <svg className="stamp-chunk-progress-ring-svg" viewBox="0 0 48 48" aria-hidden>
        <g className="stamp-chunk-progress-ring-arc" transform="rotate(-90 24 24)">
          <circle className="stamp-chunk-progress-ring-track" cx="24" cy="24" r={RING_RADIUS} />
          <circle
            className="stamp-chunk-progress-ring-fill"
            cx="24"
            cy="24"
            r={RING_RADIUS}
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={ringOffset}
          />
        </g>
        {active ? (
          <circle
            className="stamp-chunk-progress-ring-spinner"
            cx="24"
            cy="24"
            r={RING_RADIUS + 3}
          />
        ) : null}
      </svg>
      <span className="stamp-chunk-progress-ring-value" data-complete={completedPercent >= 100}>
        {percentRounded}
        <span className="stamp-chunk-progress-ring-suffix">%</span>
      </span>
    </div>
  );
}

function ChunkProgressStats({
  locale,
  summary,
  totalChunks,
  inFlightCount,
}: {
  locale: Locale;
  summary: ChunkProgressSummary;
  totalChunks: number;
  inFlightCount: number;
}) {
  const rows: {
    key: string;
    tone: "info" | "bad";
    label: string;
    value: number;
  }[] = [
    {
      key: "flight",
      tone: "info",
      label: t(locale, "stamps.generationHeaderInFlight"),
      value: inFlightCount,
    },
  ];

  if (summary.failed > 0) {
    rows.push({
      key: "failed",
      tone: "bad",
      label: statusLabel(locale, "FAILED"),
      value: summary.failed,
    });
  }

  return (
    <dl className="stamp-chunk-progress-stats">
      <div className="stamp-chunk-progress-stats-fraction">
        <dt className="sr-only">{t(locale, "stamps.generationHeaderFraction")}</dt>
        <dd>
          <span className="stamp-chunk-progress-stats-done">
            {formatQty(summary.generated, locale)}
          </span>
          <span className="stamp-chunk-progress-stats-sep">/</span>
          <span className="stamp-chunk-progress-stats-total">
            {formatQty(totalChunks, locale)}
          </span>
        </dd>
      </div>
      {rows.map((row) => (
        <div key={row.key} className="stamp-chunk-progress-stat" data-tone={row.tone}>
          <dt>{row.label}</dt>
          <dd>{formatQty(row.value, locale)}</dd>
        </div>
      ))}
    </dl>
  );
}