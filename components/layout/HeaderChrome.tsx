"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Tooltip,
} from "@dechasaejara/react";
import { cx } from "@dechasaejara/utils";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { forwardRef } from "react";
import { Button } from "@/components/ui/Button";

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
  } & Omit<ComponentPropsWithoutRef<"button">, "children" | "className">
>(function HeaderChromeButton(
  { label, badge, children, className = "", ...props },
  ref,
) {
  return (
    <Tooltip content={label} side="bottom">
      <Button
        asChild
        variant="ghost"
        size="sm"
        iconOnly
        className={cx("egms-admin-header-control", className)}
      >
        <DropdownMenuTrigger
          ref={ref}
          className="header-chrome-btn header-chrome-btn-unified"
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
      </Button>
    </Tooltip>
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
