import type { ElementType, ReactNode } from "react";
import { cn } from "@/components/layout/primitives/cn";

const GAP = {
  tight: "gap-1.5",
  sm: "gap-3",
  md: "gap-4",
  lg: "gap-6",
} as const;

type StackProps<T extends ElementType> = {
  as?: T;
  children: ReactNode;
  className?: string;
  gap?: keyof typeof GAP;
};

/** Vertical proximity grouping (labels + fields, title + description). */
export function Stack<T extends ElementType = "div">({
  as,
  children,
  className,
  gap = "md",
}: StackProps<T>) {
  const Tag = (as ?? "div") as ElementType;
  return <Tag className={cn("flex min-w-0 flex-col", GAP[gap], className)}>{children}</Tag>;
}
