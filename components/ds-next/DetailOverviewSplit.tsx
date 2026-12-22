import type { ReactNode } from "react";
import { NavIcon } from "@/components/layout/NavIcon";

export function DetailOverviewSplit({
  overview,
  lifecycle,
}: {
  overview: ReactNode;
  lifecycle?: ReactNode;
}) {
  return (
    <div className="ds-detail-overview-split">
      <div className="ds-detail-overview-split-main">{overview}</div>
      {lifecycle ? (
        <div className="ds-detail-overview-split-aside">{lifecycle}</div>
      ) : null}
    </div>
  );
}

export function DetailOverviewCard({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description?: string;
  icon?: string;
  children: ReactNode;
}) {
  return (
    <div className="ds-detail-overview-card">
      <div className="ds-detail-overview-card-head">
        <span className="ds-detail-overview-card-icon" aria-hidden>
          <NavIcon name={icon ?? "record"} />
        </span>
        <div className="min-w-0">
          <h2 className="ds-detail-overview-card-title">{title}</h2>
          {description ? (
            <p className="ds-detail-overview-card-desc">{description}</p>
          ) : null}
        </div>
        <svg
          className="ds-detail-overview-dotgrid"
          width="88"
          height="36"
          viewBox="0 0 88 36"
          aria-hidden
        >
          {Array.from({ length: 5 }).map((_, row) =>
            Array.from({ length: 12 }).map((__, col) => (
              <circle
                key={`${row}-${col}`}
                cx={4 + col * 7}
                cy={4 + row * 7}
                r="1.25"
                fill="currentColor"
              />
            )),
          )}
        </svg>
      </div>
      <div className="ds-detail-overview-card-body">{children}</div>
      <span className="ds-detail-overview-watermark" aria-hidden>
        <NavIcon name={icon ?? "record"} />
      </span>
    </div>
  );
}
