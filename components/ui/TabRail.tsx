import Link from "next/link";
import type { ReactNode } from "react";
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
  "page-list": "detail-tabs page-list-tabs",
  "detail-section": "detail-tabs detail-section-tabs",
};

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

  return (
    <nav className={variantClass[variant]} aria-label={ariaLabel} hidden={hidden}>
      <ul className="detail-tabs-list" role="tablist">
        {items.map((item) => {
          const selected = activeId === item.id;
          const controlId = item.panelId ?? `${item.id}-panel`;
          const labelId = tabDomId(item.id);
          const inner = (
            <>
              {item.icon ? <NavIcon name={item.icon} className="detail-tab-icon" /> : null}
              <span className="detail-tab-label">{item.label}</span>
              {item.count != null ? (
                <span className="detail-tab-count">{item.count}</span>
              ) : null}
            </>
          );

          return (
            <li key={item.id} role="presentation">
              {item.href ? (
                <Link
                  href={item.href}
                  id={labelId}
                  className="detail-tab"
                  role="tab"
                  aria-selected={selected}
                  aria-current={selected ? "page" : undefined}
                  aria-controls={controlId}
                >
                  {inner}
                </Link>
              ) : (
                <button
                  type="button"
                  id={labelId}
                  className="detail-tab"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={controlId}
                  onClick={() => onSelect?.(item.id)}
                >
                  {inner}
                </button>
              )}
            </li>
          );
        })}
      </ul>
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
