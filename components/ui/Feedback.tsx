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
    <div className="card ui-surface-pad ui-empty-state">
      <p className="ui-section-title">{title}</p>
      <p className="ui-section-desc">{body}</p>
    </div>
  );
}

export function Spinner({ className = "spinner" }: { className?: string }) {
  return <span className={className} aria-hidden />;
}

export function LoadingIndicator({
  label,
  className,
  size = "md",
  layout = "inline",
}: {
  label?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  layout?: "inline" | "centered" | "compact";
}) {
  const spinnerClass = [
    "spinner",
    size === "sm" && "spinner-sm",
    size === "lg" && "spinner-lg",
    layout === "inline" && "spinner-inline",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={["loading-indicator", `loading-indicator-${layout}`, className]
        .filter(Boolean)
        .join(" ")}
      role="status"
      aria-live="polite"
    >
      <Spinner className={spinnerClass} />
      {label ? <span className="loading-indicator-label">{label}</span> : null}
    </div>
  );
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
