import type { ReactNode } from "react";
import {
  DetailLayout as AgencyDetailLayout,
  DetailMeta as AgencyDetailMeta,
  DetailSummary as AgencyDetailSummary,
  SectionTitle,
  CaptionText,
} from "@dechasaejara/react";
import { NavIcon } from "@/components/layout/NavIcon";
import { DetailSectionTabs } from "@/components/ui/DetailSectionTabs";
import { GridCol, LayoutGrid } from "@/components/ui/LayoutGrid";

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
    <AgencyDetailLayout
      className="detail-layout detail-layout--record"
      tabs={sectionTabs ? <DetailSectionTabs /> : undefined}
      main={main}
      aside={aside}
    />
  );
}

export function DetailSummary({ children }: { children: ReactNode }) {
  return <AgencyDetailSummary>{children}</AgencyDetailSummary>;
}

export function DetailMeta({ label, value }: { label: string; value: ReactNode }) {
  return <AgencyDetailMeta label={label} value={value} />;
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
  const hasHead = Boolean(title || description || icon || actions);
  return (
    <section
      id={id}
      className={[
        "agency-admin-detail-panel",
        "detail-panel",
        tone === "aside" ? "agency-admin-detail-panel--aside detail-panel-aside" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      data-tab-label={tabLabel}
      data-tab-icon={tabIcon}
    >
      {hasHead ? (
        <div className="agency-admin-detail-panel-head detail-panel-head">
          <div className="agency-admin-detail-panel-heading detail-panel-heading">
            {icon ? (
              <span className="agency-admin-detail-panel-icon icon-tile" aria-hidden>
                {icon}
              </span>
            ) : title ? (
              <span className="icon-tile detail-panel-mark" aria-hidden>
                <NavIcon name="record" />
              </span>
            ) : null}
            <div className="min-w-0">
              {title ? (
                <SectionTitle className="detail-panel-title">{title}</SectionTitle>
              ) : null}
              {description ? (
                <CaptionText className="agency-admin-detail-panel-desc detail-panel-desc">
                  {description}
                </CaptionText>
              ) : null}
            </div>
          </div>
          {actions ? (
            <div className="agency-admin-detail-panel-actions detail-panel-actions">
              {actions}
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="agency-admin-detail-panel-body detail-panel-body">{children}</div>
    </section>
  );
}

export function DetailFieldGrid({ children }: { children: ReactNode }) {
  return (
    <LayoutGrid as="dl" gap="md" className="detail-field-grid agency-layout-grid">
      {children}
    </LayoutGrid>
  );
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
    <GridCol
      as="div"
      span="full"
      md={6}
      className={`detail-field agency-grid-col${icon ? " detail-field-with-icon" : ""}`}
    >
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
    </GridCol>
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
