"use client";

import type { ReactNode } from "react";
import { ListGridSkeleton } from "@/components/ui/QueryState";
import { useOrganizationScopeListLoading } from "@/components/ui/OrganizationScopeTransition";
import type { Locale } from "@/lib/i18n";

export function OrganizationScopedListContent({
  locale,
  children,
}: {
  locale?: Locale;
  children: ReactNode;
}) {
  const scopeListLoading = useOrganizationScopeListLoading();
  if (scopeListLoading) {
    return <ListGridSkeleton locale={locale} />;
  }
  return children;
}
