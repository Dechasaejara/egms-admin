"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@dechasaejara/react";
import { cx } from "@dechasaejara/utils";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { forwardRef } from "react";

/** Closes any open header DS dropdown (Escape is handled by `DropdownMenu`). */
export function closeHeaderDropdown() {
  if (typeof document === "undefined") return;
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
}

export function HeaderChromeMenu({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <DropdownMenu className={cx("header-chrome-menu agency-dropdown", className)}>
      {children}
    </DropdownMenu>
  );
}

export const HeaderChromeMenuItem = forwardRef<
  HTMLButtonElement,
  ComponentPropsWithoutRef<typeof DropdownMenuItem>
>(function HeaderChromeMenuItem({ className, ...props }, ref) {
  return (
    <DropdownMenuItem
      ref={ref}
      className={cx("header-chrome-menu-item agency-dropdown-item", className)}
      {...props}
    />
  );
});

export const HeaderChromeButton = forwardRef<
  HTMLButtonElement,
  {
    label: string;
    badge?: string;
    children: ReactNode;
    className?: string;
    /** Wider account chip (avatar + optional name). */
    profile?: boolean;
  } & Omit<ComponentPropsWithoutRef<"button">, "children">
>(function HeaderChromeButton(
  { label, badge, children, className = "", profile = false, ...props },
  ref,
) {
  return (
    <DropdownMenuTrigger
      ref={ref}
      className={cx(
        "agency-dropdown-trigger agency-button agency-button--ghost agency-button--sm",
        "header-chrome-btn header-chrome-btn-unified",
        profile
          ? "header-chrome-btn-profile egms-admin-header-account-trigger"
          : "egms-admin-header-tool",
        className,
      )}
      data-variant="ghost"
      data-size="sm"
      data-icon-only={profile ? undefined : ""}
      aria-label={label}
      {...props}
    >
      {children}
      {badge ? (
        <span className="header-chrome-badge" aria-hidden>
          {badge}
        </span>
      ) : null}
    </DropdownMenuTrigger>
  );
});

export function HeaderChromePanel({
  id,
  title,
  ariaLabel,
  children,
  align = "end",
  className = "",
}: {
  id?: string;
  title?: string;
  ariaLabel?: string;
  children: ReactNode;
  align?: "start" | "end";
  className?: string;
}) {
  return (
    <DropdownMenuContent
      id={id}
      className={cx(
        "header-chrome-panel agency-dropdown-menu",
        align === "start" && "header-chrome-panel-start",
        className,
      )}
      aria-label={ariaLabel ?? title}
    >
      {title ? <p className="header-chrome-panel-title">{title}</p> : null}
      {children}
    </DropdownMenuContent>
  );
}
