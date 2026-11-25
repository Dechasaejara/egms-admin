"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon } from "@/components/layout/NavIcon";
import { DropdownChevron } from "@/components/ui/DropdownChevron";
import type { AuthUser } from "@/lib/api/types";
import {
  canManageBroadcasts,
  canManageNotifications,
  canAccessOfficerDevicesNav,
  canReadSchedules,
  canInspectCompliance,
  canReadCompliance,
  hasAdminSystem,
  isPlatformAdmin,
} from "@/lib/auth/permissions";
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
  nested = false,
) {
  return [
    "nav-item",
    nested ? "nav-item-child" : null,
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
  const state = current ? "current" : "idle";

  return (
    <Link
      href={node.href ?? "/"}
      onClick={onNavigate}
      title={collapsed ? label : undefined}
      aria-current={current ? "page" : undefined}
      className={itemClass(state, nested)}
    >
      <span className="nav-item-icon">
        <NavIcon name={node.icon} />
      </span>
      <span className="nav-item-label">{label}</span>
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
        className={itemClass(inSection ? "section" : "idle", nested)}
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
          <NavIcon name={node.icon} />
        </span>
        <span className="nav-item-label">{label}</span>
        <DropdownChevron open={open} tone="nav" />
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
  const schedules = canReadSchedules(user);
  const broadcasts = canManageBroadcasts(user);
  const notificationOps = canManageNotifications(user);
  const fieldOfficer =
    canInspectCompliance(user) &&
    !canReadCompliance(user) &&
    !hasAdminSystem(user) &&
    !isPlatformAdmin(user);
  const officerDevices = canAccessOfficerDevicesNav(user);
  const items = useMemo(
    () =>
      filterNav(NAV_TREE, {
        admin,
        schedules,
        broadcasts,
        notificationOps,
        fieldOfficer,
        officerDevices,
      }),
    [admin, schedules, broadcasts, notificationOps, fieldOfficer, officerDevices],
  );
  const livePath = usePathname() || pathname;
  const [openIds, setOpenIds] = useState(
    () => new Set(collectOpenIds(items, livePath)),
  );
  const [trackedPath, setTrackedPath] = useState(livePath);

  if (trackedPath !== livePath) {
    setTrackedPath(livePath);
    setOpenIds((prev) => {
      const next = new Set(prev);
      for (const id of ancestorIds(items, livePath)) next.add(id);
      return next;
    });
  }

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
