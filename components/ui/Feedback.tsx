import type { ReactNode } from "react";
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
  className = "btn btn-primary w-full sm:w-auto",
  label,
  pendingLabel,
  type = "submit",
  disabled,
}: {
  locale: Locale;
  pending: boolean;
  children: ReactNode;
  className?: string;
  label?: string;
  pendingLabel?: string;
  type?: "submit" | "button";
  disabled?: boolean;
}) {
  return (
    <button
      className={className}
      disabled={pending || disabled}
      type={type}
      aria-label={label}
      aria-busy={pending}
    >
      {pending ? (
        <>
          <Spinner className="spinner spinner-inline" />
          <span>{pendingLabel ?? t(locale, "common.working")}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
