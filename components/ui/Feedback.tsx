import type { ReactNode } from "react";
import { Button, type ButtonLayout, type ButtonVariant } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";

export function EmptyState({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="card px-6 py-12 text-center">
      <p className="font-semibold text-ink">{title}</p>
      <p className="mt-1 text-sm text-ink-soft">{body}</p>
    </div>
  );
}

export function Spinner({ className = "spinner" }: { className?: string }) {
  return <span className={className} aria-hidden />;
}

export function ActionButton({
  locale,
  pending,
  children,
  variant = "primary",
  layout = "full",
  className,
  label,
  pendingLabel,
  type = "submit",
  disabled,
}: {
  locale: Locale;
  pending: boolean;
  children: ReactNode;
  variant?: ButtonVariant;
  layout?: ButtonLayout;
  className?: string;
  label?: string;
  pendingLabel?: string;
  type?: "submit" | "button";
  disabled?: boolean;
}) {
  return (
    <Button
      type={type}
      variant={variant}
      layout={layout}
      className={className}
      disabled={disabled}
      loading={pending}
      loadingLabel={pendingLabel ?? t(locale, "common.working")}
      aria-label={label}
    >
      {children}
    </Button>
  );
}
