import type { ReactNode } from "react";

/** Remount route bodies on client navigation (fresh grid state; pairs with org-scope reset). */
export default function AppRouteTemplate({ children }: { children: ReactNode }) {
  return children;
}
