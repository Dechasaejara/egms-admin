import type { ReactNode } from "react";

/**
 * Wraps every authenticated route body for consistent spacing and max-width rhythm
 * (same visual language as the Lome-style dashboard).
 */
export function RoutePage({ children }: { children: ReactNode }) {
  return <div className="route-page">{children}</div>;
}
