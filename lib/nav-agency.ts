import type { ShellNavNode } from "@dechasaejara/react";
import type { AuthUser } from "@/lib/api/types";
import {
  canAccessOfficerDevicesNav,
  canInspectCompliance,
  canManageBroadcasts,
  canManageNotifications,
  canReadCompliance,
  canReadFieldOfficers,
  canReadSchedules,
  hasAdminSystem,
  isPlatformAdmin,
} from "@/lib/auth/permissions";
import {
  filterNav,
  NAV_TREE,
  type NavAccess,
  type NavNode,
} from "@/lib/nav";
import { t, type Locale } from "@/lib/i18n";

export function navAccessForUser(user: AuthUser): NavAccess {
  return {
    admin: hasAdminSystem(user),
    schedules: canReadSchedules(user),
    broadcasts: canManageBroadcasts(user),
    notificationOps: canManageNotifications(user),
    fieldOfficer:
      canInspectCompliance(user) &&
      !canReadCompliance(user) &&
      !hasAdminSystem(user) &&
      !isPlatformAdmin(user),
    officerDevices: canAccessOfficerDevicesNav(user),
    fieldOfficers: canReadFieldOfficers(user),
  };
}

function toShellNode(node: NavNode, locale: Locale): ShellNavNode {
  return {
    id: node.id,
    label: t(locale, node.labelKey),
    icon: node.icon,
    href: node.href,
    defaultOpen: node.defaultOpen,
    children: node.children?.map((child) => toShellNode(child, locale)),
  };
}

/** Permission-filtered nav tree shaped for Mehbub `AppLayout` / `Sidebar`. */
export function agencyNavItemsForUser(
  user: AuthUser,
  locale: Locale,
): ShellNavNode[] {
  return filterNav(NAV_TREE, navAccessForUser(user)).map((node) =>
    toShellNode(node, locale),
  );
}
