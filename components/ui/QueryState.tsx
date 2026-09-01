import { ButtonLink } from "@/components/ui/Button";
import type { QueryFailure } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function PageFailure({
  locale,
  error,
}: {
  locale: Locale;
  error: QueryFailure;
}) {
  return (
    <div className="card p-6 sm:p-8" role="alert">
      <h1 className="text-lg font-semibold text-ink">
        {t(locale, "error.title")}
      </h1>
      <p className="mt-2 text-sm text-ink-soft">{error.message}</p>
    </div>
  );
}

export function SectionFailure({
  locale,
  error,
  message,
}: {
  locale: Locale;
  error?: QueryFailure;
  message?: string;
}) {
  return (
    <p className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad" role="status">
      {message || error?.message || t(locale, "error.unavailable")}
    </p>
  );
}

export function PageSkeleton({ label }: { label?: string }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      {label ? <span className="sr-only">{label}</span> : null}
      <div className="skeleton h-8 w-48 max-w-full" />
      <div className="skeleton h-4 w-full max-w-xl" />
      <div className="skeleton h-48 w-full" />
    </div>
  );
}

export function MetricsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="card p-5">
          <div className="skeleton h-4 w-24" />
          <div className="skeleton mt-3 h-8 w-16" />
          <div className="skeleton mt-2 h-3 w-32 max-w-full" />
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true">
      <div className="card p-5 sm:p-6">
        <div className="skeleton h-4 w-28" />
        <div className="skeleton mt-3 h-6 w-40" />
        <div className="skeleton mt-4 h-10 w-full max-w-md" />
      </div>
      <MetricsSkeleton />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <div className="skeleton h-5 w-32" />
          <div className="skeleton mt-4 h-56 w-full" />
        </div>
        <div className="card p-5">
          <div className="skeleton h-5 w-32" />
          <div className="skeleton mt-4 h-56 w-full" />
        </div>
      </div>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="card p-5">
      <div className="skeleton h-5 w-32" />
      <div className="skeleton mt-3 h-4 w-full max-w-md" />
    </div>
  );
}

export function ForbiddenState({ locale }: { locale: Locale }) {
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-lg font-semibold text-ink">
        {t(locale, "error.forbiddenTitle")}
      </h1>
      <p className="mt-2 text-sm text-ink-soft">
        {t(locale, "error.forbiddenBody")}
      </p>
      <ButtonLink href="/" layout="full" className="mt-4">
        {t(locale, "error.home")}
      </ButtonLink>
    </div>
  );
}

export function NotFoundState({ locale }: { locale: Locale }) {
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-lg font-semibold text-ink">
        {t(locale, "error.notFoundTitle")}
      </h1>
      <p className="mt-2 text-sm text-ink-soft">
        {t(locale, "error.notFoundBody")}
      </p>
      <ButtonLink href="/" layout="full" className="mt-4">
        {t(locale, "error.home")}
      </ButtonLink>
    </div>
  );
}
