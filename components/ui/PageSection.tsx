import type { ReactNode } from "react";

export function PageSection({
  title,
  children,
  className = "",
  actions,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
}) {
  return (
    <section className={`page-section ${className}`.trim()}>
      {title || actions ? (
        <div className="page-section-head">
          {title ? <h2 className="page-section-title">{title}</h2> : null}
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function PageStatGrid({ children }: { children: ReactNode }) {
  return <div className="page-stat-grid">{children}</div>;
}

export function PageStat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="page-stat">
      <p className="label">{label}</p>
      <p className="page-stat-value">{value}</p>
    </div>
  );
}
