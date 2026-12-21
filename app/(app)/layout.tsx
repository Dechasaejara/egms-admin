import { Suspense, type ReactNode } from "react";
import { AppLayoutSession } from "@/components/layout/AppLayoutSession";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";

export const instant = false;

/**
 * Page-first dynamic shell (A + B): layout streams session behind Suspense;
 * reference/platform chrome + write-freeze stream inside AppLayoutSession; pages own list data.
 * `instant = false` opts this segment into incremental Cache Components adoption.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<RouteSkeleton />}>
      <AppLayoutSession>{children}</AppLayoutSession>
    </Suspense>
  );
}