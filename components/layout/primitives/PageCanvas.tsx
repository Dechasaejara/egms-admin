import type { ElementType, ReactNode } from "react";
import { cn } from "@/components/layout/primitives/cn";

/** Page-level whitespace — generous padding and vertical rhythm. */
export function PageCanvas({
  children,
  className,
  as: Tag = "div",
  compact = false,
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  /** Tighter vertical rhythm for dense admin tables. */
  compact?: boolean;
}) {
  return (
    <Tag
      className={cn(
        "mx-auto w-full min-w-0 max-w-7xl",
        compact ? "space-y-4 p-4 md:p-6" : "space-y-6 p-6 md:p-8",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
