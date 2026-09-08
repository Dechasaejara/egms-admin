import type { ReactNode } from "react";

export function DetailLayout({
  main,
  aside,
}: {
  main: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="detail-layout">
      <div className="detail-layout-main">{main}</div>
      {aside ? <aside className="detail-layout-aside">{aside}</aside> : null}
    </div>
  );
}

export function DetailSummary({ children }: { children: ReactNode }) {
  return <dl className="detail-summary">{children}</dl>;
}

export function DetailMeta({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="detail-meta">
      <dt className="detail-meta-label">{label}</dt>
      <dd className="detail-meta-value">{value}</dd>
    </div>
  );
}

export function DetailPanel({
  id,
  title,
  description,
  children,
  actions,
  className = "",
  tone = "main",
}: {
  id?: string;
  title?: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
  tone?: "main" | "aside";
}) {
  const toneClass = tone === "aside" ? "detail-panel-aside" : "";
  return (
    <section id={id} className={`detail-panel ${toneClass} ${className}`.trim()}>
      {title || description || actions ? (
        <div className="detail-panel-head">
          <div className="min-w-0">
            {title ? <h2 className="detail-panel-title">{title}</h2> : null}
            {description ? <p className="detail-panel-desc">{description}</p> : null}
          </div>
          {actions ? <div className="detail-panel-actions">{actions}</div> : null}
        </div>
      ) : null}
      <div className="detail-panel-body">{children}</div>
    </section>
  );
}

export function DetailFieldGrid({ children }: { children: ReactNode }) {
  return <dl className="detail-field-grid">{children}</dl>;
}

export function DetailField({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
}) {
  const empty = value === undefined || value === null || value === "";
  return (
    <div className="detail-field">
      <dt className="detail-field-label">{label}</dt>
      <dd
        className={[
          "detail-field-value",
          mono ? "detail-field-value-mono" : "",
          empty ? "detail-field-value-empty" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {empty ? "—" : value}
      </dd>
    </div>
  );
}

export function RecordList({
  children,
  empty,
}: {
  children: ReactNode;
  empty?: ReactNode;
}) {
  return <ul className="record-list">{children}{empty}</ul>;
}

export function RecordRow({
  title,
  subtitle,
  meta,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <li className="record-row">
      <div className="record-row-main">
        <p className="record-row-title">{title}</p>
        {subtitle ? <p className="record-row-subtitle">{subtitle}</p> : null}
        {meta ? <div className="record-row-meta">{meta}</div> : null}
      </div>
      {actions ? <div className="record-row-actions">{actions}</div> : null}
    </li>
  );
}

export function DetailSubpanel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="detail-subpanel">
      <h3 className="detail-subpanel-title">{title}</h3>
      {children}
    </div>
  );
}

export function WorkflowStack({ children }: { children: ReactNode }) {
  return <div className="detail-workflow-stack">{children}</div>;
}
