"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon } from "@/components/layout/NavIcon";
import type { AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  NAV_TREE,
  ancestorIds,
  collectOpenIds,
  filterNav,
  isCurrentNavItem,
  nodeContainsPath,
  type NavNode,
} from "@/lib/nav";
import { t, type Locale } from "@/lib/i18n";

function itemClass(
  state: "idle" | "current" | "current-sub" | "section",
  collapsed: boolean,
  nested = false,
) {
  return [
    "nav-item",
    nested ? "nav-item-child" : null,
    collapsed ? "justify-center px-2" : "gap-2.5 px-3",
    state === "current"
      ? "nav-item-current"
      : state === "current-sub"
        ? "nav-item-current-sub"
        : state === "section"
          ? "nav-item-section"
          : "nav-item-idle",
  ]
    .filter(Boolean)
    .join(" ");
}

function NavLink({
  node,
  pathname,
  locale,
  collapsed,
  nested = false,
  onNavigate,
}: {
  node: NavNode;
  pathname: string;
  locale: Locale;
  collapsed: boolean;
  nested?: boolean;
  onNavigate?: () => void;
}) {
  const label = t(locale, node.labelKey);
  const current = isCurrentNavItem(node.href, pathname);
  const state = current ? (nested ? "current-sub" : "current") : "idle";

  return (
    <Link
      href={node.href ?? "/"}
      onClick={onNavigate}
      title={collapsed ? label : undefined}
      aria-current={current ? "page" : undefined}
      className={itemClass(state, collapsed, nested)}
    >
      <span className="nav-item-icon">
        <NavIcon name={node.icon} className="h-[1.125rem] w-[1.125rem]" />
      </span>
      {collapsed ? <span className="sr-only">{label}</span> : label}
    </Link>
  );
}

function NavBranch({
  node,
  pathname,
  locale,
  collapsed,
  nested = false,
  openIds,
  onToggle,
  onNavigate,
  onRequestExpand,
}: {
  node: NavNode;
  pathname: string;
  locale: Locale;
  collapsed: boolean;
  nested?: boolean;
  openIds: Set<string>;
  onToggle: (id: string, next?: boolean) => void;
  onNavigate?: () => void;
  onRequestExpand?: () => void;
}) {
  const children = node.children ?? [];
  if (!children.length) {
    return (
      <li>
        <NavLink
          node={node}
          pathname={pathname}
          locale={locale}
          collapsed={collapsed}
          nested={nested}
          onNavigate={onNavigate}
        />
      </li>
    );
  }

  const label = t(locale, node.labelKey);
  const open = openIds.has(node.id);
  const inSection = nodeContainsPath(node, pathname);
  const toggleLabel = t(
    locale,
    open ? "app.collapseSection" : "app.expandSection",
    { name: label },
  );

  return (
    <li className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-current={inSection ? "true" : undefined}
        aria-label={collapsed ? toggleLabel : undefined}
        title={collapsed ? label : undefined}
        className={itemClass(inSection ? "section" : "idle", collapsed, nested)}
        onClick={() => {
          if (collapsed) {
            onRequestExpand?.();
            onToggle(node.id, true);
            return;
          }
          onToggle(node.id);
        }}
      >
        <span className="nav-item-icon">
          <NavIcon name={node.icon} className="h-[1.125rem] w-[1.125rem]" />
        </span>
        {collapsed ? null : (
          <>
            <span className="min-w-0 flex-1 truncate text-left">{label}</span>
            <NavIcon
              name="chevron"
              className={`h-4 w-4 shrink-0 opacity-70 transition-transform duration-200 ${open ? "rotate-90" : ""}`}
            />
          </>
        )}
      </button>
      {open && !collapsed ? (
        <div className="nav-subtree">
          <ul className="nav-subtree-list">
            {children.map((child) => (
              <NavBranch
                key={child.id}
                node={child}
                pathname={pathname}
                locale={locale}
                collapsed={false}
                nested
                openIds={openIds}
                onToggle={onToggle}
                onNavigate={onNavigate}
                onRequestExpand={onRequestExpand}
              />
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

export function NavMenu({
  pathname,
  locale,
  user,
  collapsed = false,
  onNavigate,
  onRequestExpand,
}: {
  pathname: string;
  locale: Locale;
  user: AuthUser;
  collapsed?: boolean;
  onNavigate?: () => void;
  onRequestExpand?: () => void;
}) {
  const admin = hasAdminSystem(user);
  const items = useMemo(() => filterNav(NAV_TREE, admin), [admin]);
  const livePath = usePathname() || pathname;
  const [openIds, setOpenIds] = useState(
    () => new Set(collectOpenIds(items, livePath)),
  );

  useEffect(() => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      for (const id of ancestorIds(items, livePath)) next.add(id);
      return next;
    });
  }, [livePath, items]);

  function toggle(id: string, next?: boolean) {
    setOpenIds((prev) => {
      const copy = new Set(prev);
      const shouldOpen = next ?? !copy.has(id);
      if (shouldOpen) copy.add(id);
      else copy.delete(id);
      return copy;
    });
  }

  return (
    <nav aria-label={t(locale, "app.name")}>
      <ul className="sidebar-nav-list">
        {items.map((node) => (
          <NavBranch
            key={node.id}
            node={node}
            pathname={livePath}
            locale={locale}
            collapsed={collapsed}
            openIds={openIds}
            onToggle={toggle}
            onNavigate={onNavigate}
            onRequestExpand={onRequestExpand}
          />
        ))}
      </ul>
    </nav>
  );
}
