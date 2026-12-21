import type { ReactNode } from "react";
import { PageColAside, PageColMain, PageGrid } from "@/components/ui/LayoutGrid";

/** Main + optional side rail on the 12-col design grid (stacks on mobile). */
export function DashboardPersonaLayout({
  main,
  aside,
}: {
  main: ReactNode;
  aside?: ReactNode;
}) {
  if (!aside) {
    return <PageGrid gap="lg">{main}</PageGrid>;
  }

  return (
    <PageGrid gap="lg" className="egms-dashboard-persona">
      <PageColMain className="mehbub-panel-grow">{main}</PageColMain>
      <PageColAside as="aside" className="mehbub-panel-side">
        {aside}
      </PageColAside>
    </PageGrid>
  );
}
