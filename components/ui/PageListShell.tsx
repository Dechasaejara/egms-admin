import type { ReactNode } from "react";
import {
  ListPagePanel as AgencyListPagePanel,
  ListSection as AgencyListSection,
  PageEmptyState as AgencyPageEmptyState,
  PageListShell as AgencyPageListShell,
} from "@dechasaejara/react";
import { NavIcon } from "@/components/layout/NavIcon";
import { OrganizationScopedListContent } from "@/components/ui/OrganizationScopedListContent";
import type { Locale } from "@/lib/i18n";

/** Standard list-page body: PageHeader above, then DataGrid or other card content. */
export function PageListShell({
  children,
  className = "",
  locale,
  scopeAware = true,
}: {
  children: ReactNode;
  className?: string;
  locale?: Locale;
  scopeAware?: boolean;
}) {
  const body =
    scopeAware ? (
      <OrganizationScopedListContent locale={locale}>{children}</OrganizationScopedListContent>
    ) : (
      children
    );
  return <AgencyPageListShell className={className}>{body}</AgencyPageListShell>;
}

export function ListSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return <AgencyListSection title={title}>{children}</AgencyListSection>;
}

export function ListPagePanel({
  toolbar,
  children,
}: {
  toolbar?: ReactNode;
  children: ReactNode;
}) {
  return <AgencyListPagePanel toolbar={toolbar}>{children}</AgencyListPagePanel>;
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
    <AgencyPageEmptyState
      className={className}
      icon={
        <span className="icon-tile ui-empty-state-icon" aria-hidden>
          <NavIcon name={icon} />
        </span>
      }
    >
      {children}
    </AgencyPageEmptyState>
  );
}
