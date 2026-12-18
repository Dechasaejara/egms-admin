import Link from "next/link";
import { NavIcon } from "@/components/layout/NavIcon";
import { DashboardSection } from "@/components/overview/DashboardSection";
import { Surface } from "@/components/ui/Card";
import type { AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { filterNav, NAV_TREE, type NavNode } from "@/lib/nav";
import { t, type Locale } from "@/lib/i18n";

const QUICK_IDS: readonly string[] = [
  "organizations",
  "facilities",
  "stampOrders",
  "inventory",
  "audit",
  "users",
];

function flatten(nodes: NavNode[]): NavNode[] {
  const out: NavNode[] = [];
  for (const node of nodes) {
    if (node.href) out.push(node);
    if (node.children?.length) out.push(...flatten(node.children));
  }
  return out;
}

export function DashboardQuickActions({
  locale,
  user,
}: {
  locale: Locale;
  user: AuthUser;
}) {
  const admin = hasAdminSystem(user);
  const all = flatten(filterNav(NAV_TREE, admin));
  const links = QUICK_IDS.map((id) => all.find((node) => node.id === id)).filter(
    (node): node is NavNode & { href: string } => Boolean(node?.href),
  );

  if (links.length === 0) return null;

  return (
    <Surface>
      <DashboardSection
        title={t(locale, "overview.quickActionsTitle")}
        description={t(locale, "overview.quickActionsDescription")}
      />
      <ul className="dashboard-quick-actions mt-4">
        {links.map((item) => (
          <li key={item.id}>
            <Link href={item.href} className="dashboard-quick-action card-interactive">
              <span className="icon-tile dashboard-quick-action-icon" aria-hidden>
                <NavIcon name={item.icon} />
              </span>
              <span className="dashboard-quick-action-label">{t(locale, item.labelKey)}</span>
              <NavIcon name="chevron" className="ui-icon-sm dashboard-quick-action-chevron" />
            </Link>
          </li>
        ))}
      </ul>
    </Surface>
  );
}
