"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@dechasaejara/react";
import { cx } from "@dechasaejara/utils";
import { NavIcon } from "@/components/layout/NavIcon";

export type TabRailItem = {
  id: string;
  label: string;
  /** Omitted or null hides the count pill */
  count?: number | null;
  icon?: string | null;
  /** When set, tab is a navigation link (list pages). */
  href?: string;
  /** `role="tabpanel"` id for `aria-controls` */
  panelId?: string;
};

export function tabDomId(tabId: string) {
  return `tab-${tabId}`;
}

type TabRailVariant = "page-list" | "detail-section";

const variantClass: Record<TabRailVariant, string> = {
  "page-list": "detail-tabs page-list-tabs agency-tabs-rail",
  "detail-section": "detail-tabs detail-section-tabs agency-tabs-rail",
};

const variantStyle: Record<TabRailVariant, "underline" | "pills"> = {
  "page-list": "underline",
  "detail-section": "pills",
};

function TabInner({ item }: { item: TabRailItem }) {
  return (
    <>
      {item.icon ? (
        <NavIcon name={item.icon} className="detail-tab-icon agency-tabs-leading" />
      ) : null}
      <span className="detail-tab-label">{item.label}</span>
      {item.count != null ? (
        <span className="detail-tab-count agency-tabs-badge">{item.count}</span>
      ) : null}
    </>
  );
}

export function TabRail({
  activeId,
  items,
  ariaLabel,
  variant = "page-list",
  hidden,
  onSelect,
}: {
  activeId: string;
  items: TabRailItem[];
  ariaLabel: string;
  variant?: TabRailVariant;
  hidden?: boolean;
  onSelect?: (id: string) => void;
}) {
  if (items.length < 2) return null;

  const linkMode = items.every((item) => Boolean(item.href));

  return (
    <nav
      className={variantClass[variant]}
      aria-label={ariaLabel}
      hidden={hidden}
    >
      <Tabs
        value={activeId}
        onValueChange={(id) => {
          if (!linkMode) onSelect?.(id);
        }}
        variant={variantStyle[variant]}
        size={variant === "detail-section" ? "sm" : "md"}
        className="agency-tabs-rail-root"
      >
        <TabsList className="detail-tabs-list">
          {items.map((item) => {
            const selected = activeId === item.id;
            const controlId = item.panelId ?? `${item.id}-panel`;
            const labelId = tabDomId(item.id);

            if (item.href) {
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  id={labelId}
                  role="tab"
                  aria-selected={selected}
                  aria-current={selected ? "page" : undefined}
                  aria-controls={controlId}
                  data-state={selected ? "active" : "inactive"}
                  className={cx(
                    "agency-tabs-trigger",
                    "detail-tab",
                    selected && "agency-tabs-trigger--active",
                  )}
                >
                  <TabInner item={item} />
                </Link>
              );
            }

            return (
              <TabsTrigger
                key={item.id}
                value={item.id}
                id={labelId}
                aria-controls={controlId}
                leading={
                  item.icon ? (
                    <NavIcon name={item.icon} className="detail-tab-icon" />
                  ) : undefined
                }
                badge={
                  item.count != null ? (
                    <span className="detail-tab-count">{item.count}</span>
                  ) : undefined
                }
                className="detail-tab"
              >
                {item.label}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>
    </nav>
  );
}

/** Wrapper for list-page tab content below {@link TabRail} (link mode). */
export function PageListTabPanel({
  panelId,
  tabId,
  children,
}: {
  panelId: string;
  tabId: string;
  children: ReactNode;
}) {
  return (
    <div role="tabpanel" id={panelId} aria-labelledby={tabDomId(tabId)}>
      {children}
    </div>
  );
}