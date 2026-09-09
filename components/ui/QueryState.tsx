import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/Button";
import type { QueryFailure } from "@/lib/query";
import { queryFailureMessage, t, type Locale } from "@/lib/i18n";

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
      <p className="mt-2 text-sm text-ink-soft">{queryFailureMessage(locale, error)}</p>
      {error.details?.length ? (
        <ul className="form-errors-list mt-3">
          {error.details.map((detail, index) => (
            <li key={`${index}-${detail}`}>{detail}</li>
          ))}
        </ul>
      ) : null}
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
    <div className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad" role="status">
      <p>{message || (error ? queryFailureMessage(locale, error) : undefined) || t(locale, "error.unavailable")}</p>
      {error?.details?.length ? (
        <ul className="form-errors-list mt-2">
          {error.details.map((detail, index) => (
            <li key={`${index}-${detail}`}>{detail}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function SkeletonBar({
  className = "",
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={["skeleton skeleton-shimmer", className].filter(Boolean).join(" ")}
      style={style}
      aria-hidden
    />
  );
}

function PageHeaderSkeleton() {
  return (
    <div className="page-header page-skeleton-header" aria-hidden>
      <SkeletonBar className="h-3 w-32 max-w-full" />
      <div className="page-skeleton-title-row mt-4">
        <SkeletonBar className="page-skeleton-icon" />
        <div className="min-w-0 flex-1 space-y-2">
          <SkeletonBar className="h-8 w-full max-w-md" />
          <SkeletonBar className="h-4 w-full max-w-sm" />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <SkeletonBar className="h-6 w-20 rounded-full" />
        <SkeletonBar className="h-6 w-24 rounded-full" />
      </div>
    </div>
  );
}

function DetailFieldSkeletonRows({ count = 6 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="detail-skeleton-field">
          <SkeletonBar className="h-3.5 w-24 max-w-full" />
          <SkeletonBar
            className="h-4 w-full"
            style={{ maxWidth: `${55 + ((index + 1) % 4) * 12}%` }}
          />
        </div>
      ))}
    </>
  );
}

function DetailPanelSkeleton({
  fields = 6,
  gridRows = 0,
}: {
  fields?: number;
  gridRows?: number;
}) {
  return (
    <div className="detail-skeleton-panel">
      <div className="detail-skeleton-panel-head">
        <SkeletonBar className="h-3 w-28 max-w-full" />
      </div>
      {fields > 0 ? <DetailFieldSkeletonRows count={fields} /> : null}
      {gridRows > 0 ? (
        <>
          <div className="detail-skeleton-toolbar">
            <SkeletonBar className="h-9 w-full max-w-xs" />
            <SkeletonBar className="h-4 w-24" />
          </div>
          {Array.from({ length: gridRows }, (_, index) => (
            <div key={index} className="detail-skeleton-row">
              <SkeletonBar className="h-4 w-full max-w-xs" />
              <SkeletonBar className="h-4 w-full max-w-[8rem]" />
              <SkeletonBar className="h-4 w-full max-w-[6rem]" />
            </div>
          ))}
        </>
      ) : null}
    </div>
  );
}

function AsidePanelSkeleton({ actions = 3 }: { actions?: number }) {
  return (
    <div className="detail-skeleton-panel">
      <div className="detail-skeleton-panel-head">
        <SkeletonBar className="h-3 w-32 max-w-full" />
        <SkeletonBar className="mt-2 h-3.5 w-full max-w-none" />
      </div>
      <div className="detail-skeleton-aside-actions">
        {Array.from({ length: actions }, (_, index) => (
          <SkeletonBar key={index} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}

export function DetailSkeleton({
  label,
  aside = true,
}: {
  label?: string;
  aside?: boolean;
}) {
  return (
    <div className="page-stack" aria-busy="true" aria-live="polite">
      {label ? <span className="sr-only">{label}</span> : null}
      <PageHeaderSkeleton />
      <div className="detail-layout">
        <div className="detail-layout-main">
          <DetailPanelSkeleton fields={8} />
          <DetailPanelSkeleton fields={0} gridRows={5} />
        </div>
        {aside ? (
          <aside className="detail-layout-aside">
            <AsidePanelSkeleton />
          </aside>
        ) : null}
      </div>
    </div>
  );
}

export function ListPageSkeleton({ label }: { label?: string }) {
  return (
    <div className="page-stack" aria-busy="true" aria-live="polite">
      {label ? <span className="sr-only">{label}</span> : null}
      <PageHeaderSkeleton />
      <div className="detail-layout">
        <div className="detail-layout-main">
          <DetailPanelSkeleton fields={0} gridRows={8} />
        </div>
      </div>
    </div>
  );
}

export function PageSkeleton({ label }: { label?: string }) {
  return <ListPageSkeleton label={label} />;
}

export function MetricsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="card p-5">
          <SkeletonBar className="h-4 w-24" />
          <SkeletonBar className="mt-3 h-8 w-16" />
          <SkeletonBar className="mt-2 h-3 w-32 max-w-full" />
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="page-stack" aria-busy="true">
      <div className="card p-5 sm:p-6">
        <SkeletonBar className="h-4 w-28" />
        <SkeletonBar className="mt-3 h-6 w-40" />
        <SkeletonBar className="mt-4 h-10 w-full max-w-md" />
      </div>
      <MetricsSkeleton />
      <div className="card p-5 sm:p-6">
        <SkeletonBar className="h-4 w-24" />
        <SkeletonBar className="mt-3 h-6 w-40" />
        <div className="mt-4 flex flex-wrap gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <SkeletonBar key={index} className="h-10 w-24 rounded-full" />
          ))}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="card p-5">
            <SkeletonBar className="h-5 w-32" />
            <SkeletonBar className="mt-4 h-56 w-full" />
          </div>
          <div className="card p-5">
            <SkeletonBar className="h-5 w-32" />
            <SkeletonBar className="mt-4 h-56 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="card p-5">
      <SkeletonBar className="h-5 w-32" />
      <SkeletonBar className="mt-3 h-4 w-full max-w-md" />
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
