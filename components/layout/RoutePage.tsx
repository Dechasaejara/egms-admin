import type { ReactNode } from "react";
import { PageContentStack } from "@/components/layout/AppMainLayout";

/**
 * Wraps every authenticated route body for consistent DS spacing.
 */
export function RoutePage({ children }: { children: ReactNode }) {
  return <PageContentStack className="route-page">{children}</PageContentStack>;
}