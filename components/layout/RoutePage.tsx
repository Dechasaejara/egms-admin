import type { ReactNode } from "react";
import { PageGrid } from "@/components/ui/LayoutGrid";

/**
 * Wraps every authenticated route body on the Mehbub 12-column design grid.
 * Direct children span full width by default; use GridCol / PageCol* for splits.
 */
export function RoutePage({ children }: { children: ReactNode }) {
  return (
    <PageGrid gap="md" className="route-page egms-route-page-grid">
      {children}
    </PageGrid>
  );
}
