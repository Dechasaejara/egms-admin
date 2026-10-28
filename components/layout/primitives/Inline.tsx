import type { ElementType, ReactNode } from "react";
import { cn } from "@/components/layout/primitives/cn";

const GAP = {
  sm: "gap-2",
  md: "gap-3",
  lg: "gap-4",
} as const;

type InlineProps<T extends ElementType> = {
  as?: T;
  children: ReactNode;
  className?: string;
  gap?: keyof typeof GAP;
  align?: "start" | "center" | "end" | "stretch";
  justify?: "start" | "center" | "end" | "between";
  wrap?: boolean;
};

/** Horizontal grouping — toolbars, meta rows, chip clusters. */
export function Inline<T extends ElementType = "div">({
  as,
  children,
  className,
  gap = "md",
  align = "center",
  justify = "start",
  wrap = true,
}: InlineProps<T>) {
  const Tag = (as ?? "div") as ElementType;
  const alignClass = {
    start: "items-start",
    center: "items-center",
    end: "items-end",
    stretch: "items-stretch",
  }[align];
  const justifyClass = {
    start: "justify-start",
    center: "justify-center",
    end: "justify-end",
    between: "justify-between",
  }[justify];

  return (
    <Tag
      className={cn(
        "flex min-w-0",
        wrap && "flex-wrap",
        GAP[gap],
        alignClass,
        justifyClass,
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/** Primary actions row — CTAs get full visual weight via `.btn-primary`. */
export function PrimaryActions({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Inline
      gap="md"
      justify="end"
      className={cn("w-full flex-col sm:flex-row", className)}
    >
      {children}
    </Inline>
  );
}
