"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { BreadcrumbItem } from "@dechasaejara/react";
import { cx } from "@/components/theme";

/**
 * Mehbub `agency-breadcrumb` markup with Next.js client navigation.
 * (DS `Breadcrumb` renders plain `<a>` tags.)
 */
export function AppBreadcrumb({
  items,
  ariaLabel,
  className,
  separator = "/",
  homeIconMuted = true,
}: {
  items: BreadcrumbItem[];
  ariaLabel: string;
  className?: string;
  separator?: ReactNode;
  /** First crumb is often a home icon — use muted link tone. */
  homeIconMuted?: boolean;
}) {
  if (!items.length) return null;

  return (
    <nav aria-label={ariaLabel} className={cx("agency-breadcrumb", className)}>
      <ol className="agency-breadcrumb-list">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const href = item.href;
          const isHome = index === 0 && homeIconMuted;

          return (
            <li key={`crumb-${index}`} className="agency-breadcrumb-item">
              {isLast || !href ? (
                <span
                  className="agency-breadcrumb-current"
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={href}
                  className={cx(
                    "agency-breadcrumb-link",
                    isHome && "agency-breadcrumb-link--home",
                  )}
                >
                  {item.label}
                </Link>
              )}
              {!isLast ? (
                <span className="agency-breadcrumb-separator" aria-hidden>
                  {separator}
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}