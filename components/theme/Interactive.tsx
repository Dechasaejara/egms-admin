import type { ElementType, ReactNode } from "react";
import { cx, themeMotion } from "@/components/theme/classes";

type InteractiveProps<T extends ElementType> = {
  as?: T;
  children: ReactNode;
  className?: string;
  lift?: boolean;
  glow?: boolean;
  press?: boolean;
};

/** Shared hover / press / highlight wrapper for cards, rows, and tiles. */
export function Interactive<T extends ElementType = "div">({
  as,
  children,
  className,
  lift = true,
  glow = false,
  press = true,
}: InteractiveProps<T>) {
  const Tag = (as ?? "div") as ElementType;
  return (
    <Tag
      className={cx(
        lift && themeMotion.lift,
        glow && themeMotion.glow,
        press && themeMotion.press,
        className,
      )}
    >
      {children}
    </Tag>
  );
}
