import { TabRail, type TabRailItem } from "@/components/ui/TabRail";

export type PageListTabItem = {
  id: string;
  label: string;
  count?: number;
  href: string;
  panelId?: string;
};

export function PageListTabNav({
  activeId,
  tabs,
  ariaLabel,
}: {
  activeId: string;
  tabs: PageListTabItem[];
  ariaLabel: string;
}) {
  const items: TabRailItem[] = tabs.map((tab) => ({
    id: tab.id,
    label: tab.label,
    count: tab.count,
    href: tab.href,
    panelId: tab.panelId,
  }));

  return <TabRail activeId={activeId} items={items} ariaLabel={ariaLabel} variant="page-list" />;
}
