import type { ElementType, ReactNode } from "react";
import { cn } from "@/components/layout/primitives/cn";

type TextProps<T extends ElementType> = {
  as?: T;
  children: ReactNode;
  className?: string;
};

/** Primary page heading — high contrast, tight tracking. */
export function PageTitle({ as: Tag = "h1", children, className }: TextProps<"h1">) {
  return (
    <Tag
      className={cn(
        "text-2xl font-bold tracking-tight text-foreground md:text-3xl",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/** Section / card heading. */
export function SectionTitle({ as: Tag = "h2", children, className }: TextProps<"h2">) {
  return (
    <Tag
      className={cn(
        "text-lg font-semibold tracking-tight text-foreground md:text-xl",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/** Supporting line under a title. */
export function LeadText({ as: Tag = "p", children, className }: TextProps<"p">) {
  return (
    <Tag className={cn("max-w-2xl text-base leading-relaxed text-foreground-muted", className)}>
      {children}
    </Tag>
  );
}

/** Captions, hints, meta — low emphasis. */
export function CaptionText({
  as: Tag = "p",
  children,
  className,
  id,
  role,
}: TextProps<"p"> & { id?: string; role?: string }) {
  return (
    <Tag id={id} role={role} className={cn("text-sm leading-snug text-foreground-muted", className)}>
      {children}
    </Tag>
  );
}

export function EyebrowText({ as: Tag = "p", children, className }: TextProps<"p">) {
  return (
    <Tag
      className={cn(
        "text-xs font-bold uppercase tracking-widest text-foreground-muted",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
