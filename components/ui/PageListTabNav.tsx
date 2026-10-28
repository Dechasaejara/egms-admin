import Link from "next/link";

export type PageListTabItem = {
  id: string;
  label: string;
  count: number;
  href: string;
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
  return (
    <nav className="detail-tabs page-list-tabs" aria-label={ariaLabel}>
      <ul className="detail-tabs-list" role="tablist">
        {tabs.map((tab) => {
          const selected = activeId === tab.id;
          return (
            <li key={tab.id} role="presentation">
              <Link
                href={tab.href}
                className="detail-tab"
                role="tab"
                aria-selected={selected}
                aria-current={selected ? "page" : undefined}
              >
                <span className="detail-tab-label">{tab.label}</span>
                <span className="detail-tab-count">{tab.count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
