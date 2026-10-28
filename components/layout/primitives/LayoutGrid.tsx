import type { ElementType, ReactNode } from "react";
import { cn } from "@/components/layout/primitives/cn";

type ColSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | "full";

const SPAN: Record<ColSpan, string> = {
  1: "md:col-span-1",
  2: "md:col-span-2",
  3: "md:col-span-3",
  4: "md:col-span-4",
  5: "md:col-span-5",
  6: "md:col-span-6",
  7: "md:col-span-7",
  8: "md:col-span-8",
  9: "md:col-span-9",
  10: "md:col-span-10",
  11: "md:col-span-11",
  12: "md:col-span-12",
  full: "md:col-span-12",
};

/** Responsive 12-column page grid — no arbitrary positioning. */
export function LayoutGrid({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
}) {
  return (
    <Tag className={cn("grid min-w-0 grid-cols-1 gap-6 md:grid-cols-12", className)}>
      {children}
    </Tag>
  );
}

export function GridCol({
  children,
  className,
  span = "full",
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  span?: ColSpan;
  as?: ElementType;
}) {
  return (
    <Tag className={cn("min-w-0 col-span-1", SPAN[span], className)}>{children}</Tag>
  );
}
