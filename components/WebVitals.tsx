"use client";

import { useReportWebVitals } from "next/web-vitals";

type ReportWebVitalsCallback = Parameters<typeof useReportWebVitals>[0];

const seen = new Set<string>();

const logWebVitals: ReportWebVitalsCallback =
  process.env.NODE_ENV === "development"
    ? (metric) => {
        const key = `${metric.name}:${metric.id}`;
        if (seen.has(key)) return;
        seen.add(key);
        console.info(
          "[web-vitals]",
          metric.name,
          metric.value,
          metric.rating ?? "",
          "navigationURL" in metric ? String(metric.navigationURL ?? "") : "",
        );
      }
    : () => {};

export function WebVitals() {
  useReportWebVitals(logWebVitals);
  return null;
}
