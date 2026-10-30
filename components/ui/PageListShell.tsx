import type { ReactNode } from "react";
import { NavIcon } from "@/components/layout/NavIcon";
import { themeSurface } from "@/components/theme";

/** Standard list-page body: PageHeader above, then DataGrid or other card content. */
export function PageListShell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`page-list-shell ${className}`.trim()}>{children}</div>;
}

export function ListSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="list-section">
      <h2 className="ui-section-title">{title}</h2>
      {children}
    </section>
  );
}

export function ListPagePanel({
  toolbar,
  children,
}: {
  toolbar?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="list-page-panel">
      {toolbar ? <div className="list-page-toolbar">{toolbar}</div> : null}
      <div className="list-page-body">{children}</div>
    </section>
  );
}

export function PageEmptyState({
  children,
  className = "",
  icon = "overview",
}: {
  children: ReactNode;
  className?: string;
  icon?: string;
}) {
  return (
    <div className={`${themeSurface.empty} ${className}`.trim()} role="status">
      <span className="icon-tile ui-empty-state-icon" aria-hidden>
        <NavIcon name={icon} />
      </span>
      <div className="ui-empty-state-copy">{children}</div>
    </div>
  );
}
