import type { ReactNode } from "react";

function cx(...parts: Array<string | false | undefined>) {
  return parts.filter(Boolean).join(" ");
}

/** Grouped block on a page — same card shell as dashboard sections. */
export function PageSection({
  title,
  icon,
  children,
  className = "",
  actions,
  pad = true,
}: {
  title?: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
  pad?: boolean;
}) {
  return (
    <section className={cx("page-section", pad && "card ui-surface-pad ui-glow", className)}>
      {title || icon || actions ? (
        <div className="page-section-head">
          <div className="page-section-heading">
            {icon ? <span className="icon-tile">{icon}</span> : null}
            {title ? <h2 className="ui-section-title page-section-title">{title}</h2> : null}
          </div>
          {actions ? <div className="page-section-actions">{actions}</div> : null}
        </div>
      ) : null}
      <div className="page-section-body">{children}</div>
    </section>
  );
}

export function PageStatGrid({ children }: { children: ReactNode }) {
  return <div className="page-stat-grid">{children}</div>;
}

export function PageStat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="page-stat">
      <p className="ui-section-desc">{label}</p>
      <p className="ui-metric-value page-stat-value">{value}</p>
    </div>
  );
}
