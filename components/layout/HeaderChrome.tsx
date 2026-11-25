"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { DropdownChevron } from "@/components/ui/DropdownChevron";

export function HeaderChromeCluster({ children }: { children: ReactNode }) {
  return <div className="header-chrome-cluster">{children}</div>;
}

export function HeaderChromeMenu({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`header-chrome-menu ${className}`.trim()}>{children}</div>;
}

export function HeaderChromeButton({
  label,
  expanded,
  badge,
  showChevron = true,
  children,
  className = "",
  ...props
}: {
  label: string;
  expanded?: boolean;
  badge?: string;
  /** Chevron affordance for menu triggers (default on). */
  showChevron?: boolean;
  children: ReactNode;
  className?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  return (
    <button
      type="button"
      className={`header-chrome-btn ${className}`.trim()}
      aria-label={label}
      aria-expanded={expanded}
      {...props}
    >
      {children}
      {badge ? (
        <span className="header-chrome-badge" aria-hidden>
          {badge}
        </span>
      ) : null}
      {showChevron ? <DropdownChevron open={expanded} tone="header" /> : null}
    </button>
  );
}

export function HeaderChromePanel({
  id,
  title,
  ariaLabel,
  children,
  align = "end",
}: {
  id?: string;
  title?: string;
  ariaLabel?: string;
  children: ReactNode;
  align?: "start" | "end";
}) {
  return (
    <div
      id={id}
      className={`header-chrome-panel ${align === "start" ? "header-chrome-panel-start" : ""}`.trim()}
      role="menu"
      aria-label={ariaLabel ?? title}
    >
      {title ? <p className="header-chrome-panel-title">{title}</p> : null}
      {children}
    </div>
  );
}
