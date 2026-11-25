import type { ReactNode } from "react";
import { NavIcon } from "@/components/layout/NavIcon";
import { DetailSectionTabs } from "@/components/ui/DetailSectionTabs";

export function DetailLayout({
  main,
  aside,
  sectionTabs = true,
}: {
  main: ReactNode;
  aside?: ReactNode;
  /** False stacks all main panels (factory monitor console). */
  sectionTabs?: boolean;
}) {
  return (
    <div className="detail-layout detail-layout--record">
      {sectionTabs ? <DetailSectionTabs /> : null}
      <div className="detail-layout-body">
        <div className="detail-layout-main">
          <div className="detail-stage">{main}</div>
        </div>
        {aside ? <aside className="detail-layout-aside">{aside}</aside> : null}
      </div>
    </div>
  );
}

export function DetailSummary({ children }: { children: ReactNode }) {
  return <dl className="detail-summary">{children}</dl>;
}

export function DetailMeta({ label, value }: { label: string; value: ReactNode }) {
  const pill =
    typeof value === "string" || typeof value === "number" ? (
      <span className="detail-value-pill">{value}</span>
    ) : (
      value
    );
  return (
    <div className="detail-meta">
      <dt className="detail-meta-label">{label}</dt>
      <dd className="detail-meta-value">{pill}</dd>
    </div>
  );
}

export function DetailPanel({
  id,
  title,
  description,
  icon,
  children,
  actions,
  className = "",
  tone = "main",
  tabLabel,
  tabIcon,
}: {
  id?: string;
  title?: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
  tone?: "main" | "aside";
  tabLabel?: string;
  tabIcon?: string;
}) {
  const toneClass = tone === "aside" ? "detail-panel-aside" : "";
  return (
    <section
      id={id}
      className={`detail-panel ${toneClass} ${className}`.trim()}
      data-tab-label={tabLabel}
      data-tab-icon={tabIcon}
    >
      {title || description || icon || actions ? (
        <div className="detail-panel-head">
          <div className="detail-panel-heading">
            {icon ? (
              <span className="icon-tile">{icon}</span>
            ) : title ? (
              <span className="icon-tile detail-panel-mark" aria-hidden>
                <NavIcon name="record" />
              </span>
            ) : null}
            <div className="min-w-0">
              {title ? <h2 className="ui-section-title detail-panel-title">{title}</h2> : null}
              {description ? <p className="ui-section-desc detail-panel-desc">{description}</p> : null}
            </div>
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
  icon,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
  icon?: string;
}) {
  const empty = value === undefined || value === null || value === "";
  return (
    <div className={`detail-field${icon ? " detail-field-with-icon" : ""}`}>
      {icon ? (
        <span className="detail-field-icon" aria-hidden>
          <NavIcon name={icon} />
        </span>
      ) : null}
      <div className="detail-field-copy">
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
