import type { ReactNode } from "react";
import { cn } from "@/components/layout/primitives/cn";
import { Stack } from "@/components/layout/primitives/Stack";
import { CaptionText } from "@/components/layout/primitives/Typography";

/** Tight label + control + hint grouping (proximity). */
export function FieldGroup({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
  required,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
  className?: string;
  required?: boolean;
}) {
  return (
    <Stack gap="tight" className={className}>
      <label htmlFor={htmlFor} className="label">
        {label}
        {required ? (
          <span className="text-bad" aria-hidden>
            {" "}
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint && !error ? <CaptionText id={htmlFor ? `${htmlFor}-hint` : undefined}>{hint}</CaptionText> : null}
      {error ? (
        <CaptionText className="text-bad" role="alert">
          {error}
        </CaptionText>
      ) : null}
    </Stack>
  );
}

/** Multi-column form grid on 12-col system. */
export function FormGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid min-w-0 grid-cols-1 gap-6 md:grid-cols-12", className)}>
      {children}
    </div>
  );
}

export function FormGridItem({
  children,
  span = 6,
  className,
}: {
  children: ReactNode;
  span?: 3 | 4 | 6 | 8 | 12;
  className?: string;
}) {
  const spanClass = {
    3: "md:col-span-3",
    4: "md:col-span-4",
    6: "md:col-span-6",
    8: "md:col-span-8",
    12: "md:col-span-12",
  }[span];

  return <div className={cn("min-w-0 col-span-1", spanClass, className)}>{children}</div>;
}
