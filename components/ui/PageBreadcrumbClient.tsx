"use client";

import type { BreadcrumbItem } from "@dechasaejara/react";
import { AppBreadcrumb } from "@/components/ui/AppBreadcrumb";

export function PageBreadcrumbClient({
  ariaLabel,
  items,
  className = "page-header-crumb",
}: {
  ariaLabel: string;
  items: BreadcrumbItem[];
  className?: string;
}) {
  return (
    <AppBreadcrumb ariaLabel={ariaLabel} items={items} className={className} homeIconMuted />
  );
}