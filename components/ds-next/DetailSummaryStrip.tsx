"use client";

import type { ReactNode } from "react";
import { NavIcon } from "@/components/layout/NavIcon";
import { selectDetailTab } from "@/components/ds-next/select-detail-tab";

export type DetailSummaryTone = "primary" | "blue" | "gold" | "teal";

export type DetailSummaryMetric = {
  id: string;
  label: string;
  value: ReactNode;
  icon?: string;
  tone?: DetailSummaryTone;
  tabId?: string;
};

const TONE_CYCLE: DetailSummaryTone[] = ["primary", "blue", "gold", "teal"];

export function DetailSummaryStrip({
  metrics,
  ariaLabel,
}: {
  metrics: DetailSummaryMetric[];
  ariaLabel: string;
}) {
  if (metrics.length === 0) return null;

  return (
    <section className="ds-detail-summary" aria-label={ariaLabel}>
      {metrics.map((metric, index) => {
        const tone = metric.tone ?? TONE_CYCLE[index % TONE_CYCLE.length];
        const interactive = Boolean(metric.tabId);
        const content = (
          <>
            <div className="ds-detail-summary-main">
              {metric.icon ? (
                <span className="ds-detail-summary-icon" aria-hidden>
                  <NavIcon name={metric.icon} />
                </span>
              ) : null}
              <div className="ds-detail-summary-copy">
                <p className="ds-detail-summary-value">{metric.value}</p>
                <p className="ds-detail-summary-label">{metric.label}</p>
              </div>
            </div>
            <span className="ds-detail-summary-chevron" aria-hidden>
              <NavIcon name="chevron" />
            </span>
          </>
        );

        if (interactive) {
          return (
            <button
              key={metric.id}
              type="button"
              className={`ds-detail-summary-card ds-detail-summary-card--${tone}`}
              onClick={() => selectDetailTab(metric.tabId!)}
            >
              {content}
            </button>
          );
        }

        return (
          <div
            key={metric.id}
            className={`ds-detail-summary-card ds-detail-summary-card--${tone}`}
          >
            {content}
          </div>
        );
      })}
    </section>
  );
}
