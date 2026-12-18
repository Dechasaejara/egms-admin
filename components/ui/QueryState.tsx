import type { CSSProperties } from "react";
import {
  ListGridSkeleton as AgencyListGridSkeleton,
  PageErrorState,
  PageLoadingState,
  PageStatGrid,
  SectionErrorState,
} from "@dechasaejara/react";
import { PageContentStack } from "@/components/layout/AppMainLayout";
import { ButtonLink } from "@/components/ui/Button";
import { Surface } from "@/components/ui/Card";
import type { QueryFailure } from "@/lib/query";
import {
  queryFailureMessage,
  queryFailureTechnicalLines,
  t,
  type Locale,
} from "@/lib/i18n";
import { GatewayFailureBackoffMarker } from "@/components/ui/GatewayFailureBackoffMarker";
import { PageFailureActions } from "@/components/ui/PageFailureActions";

export function PageFailure({
  locale,
  error,
}: {
  locale: Locale;
  error: QueryFailure;
}) {
  const technical = queryFailureTechnicalLines(error);
  const showInlineDetails = Boolean(error.details?.length) && technical.length === 0;

  return (
    <div className="agency-admin-page-error-wrap">
      <GatewayFailureBackoffMarker error={error} />
      <PageErrorState
        error={{
          title: t(locale, "error.title"),
          message: queryFailureMessage(locale, error),
          details: showInlineDetails ? error.details : undefined,
        }}
      />
      <PageFailureActions locale={locale} />
      {technical.length > 0 ? (
        <details className="mt-4 text-sm text-muted">
          <summary className="cursor-pointer font-medium text-ink">
            {t(locale, "error.technicalDetails")}
          </summary>
          <ul className="form-errors-list mt-2">
            {technical.map((line, index) => (
              <li key={`${index}-${line}`} className="font-mono text-xs break-all">
                {line}
              </li>
            ))}
          </ul>
        </details>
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
    <SectionErrorState
      message={
        message ||
        (error ? queryFailureMessage(locale, error) : undefined) ||
        t(locale, "error.unavailable")
      }
      details={error?.details}
    />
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

function PageLoadingSpinner({ locale }: { locale?: Locale }) {
  const label = locale ? t(locale, "common.loading") : undefined;
  return <PageLoadingState label={label} />;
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
        <SkeletonBar className="h-6 w-20 rounded-[var(--radius-card)]" />
        <SkeletonBar className="h-6 w-24 rounded-[var(--radius-card)]" />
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
  locale,
  aside = true,
}: {
  label?: string;
  locale?: Locale;
  aside?: boolean;
}) {
  return (
    <PageContentStack aria-busy="true" aria-live="polite">
      {label ? <span className="sr-only">{label}</span> : null}
      <PageLoadingSpinner locale={locale} />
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
    </PageContentStack>
  );
}

export function ListPageSkeleton({
  label,
  locale,
}: {
  label?: string;
  locale?: Locale;
}) {
  return (
    <PageContentStack aria-busy="true" aria-live="polite">
      {label ? <span className="sr-only">{label}</span> : null}
      <PageLoadingSpinner locale={locale} />
      <PageHeaderSkeleton />
      <div className="detail-layout">
        <div className="detail-layout-main">
          <DetailPanelSkeleton fields={0} gridRows={8} />
        </div>
      </div>
    </PageContentStack>
  );
}

export function ListGridSkeleton({ locale }: { locale?: Locale }) {
  const label = locale ? t(locale, "common.loading") : "Loading";
  return <AgencyListGridSkeleton label={label} />;
}

export function PageSkeleton({ label }: { label?: string }) {
  return <ListPageSkeleton label={label} />;
}

export function MetricsSkeleton() {
  return (
    <PageStatGrid>
      {Array.from({ length: 4 }, (_, index) => (
        <Surface key={index}>
          <SkeletonBar className="h-4 w-24" />
          <SkeletonBar className="mt-3 h-8 w-16" />
          <SkeletonBar className="mt-2 h-3 w-32 max-w-full" />
        </Surface>
      ))}
    </PageStatGrid>
  );
}

export function DashboardSkeleton({ locale }: { locale?: Locale } = {}) {
  return (
    <PageContentStack aria-busy="true" aria-live="polite">
      <PageLoadingSpinner locale={locale} />
      <Surface>
        <SkeletonBar className="h-4 w-28" />
        <SkeletonBar className="mt-3 h-6 w-40" />
        <SkeletonBar className="mt-4 h-10 w-full max-w-md" />
      </Surface>
      <MetricsSkeleton />
      <Surface>
        <SkeletonBar className="h-4 w-24" />
        <SkeletonBar className="mt-3 h-6 w-40" />
        <div className="mt-4 flex flex-wrap gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <SkeletonBar key={index} className="h-10 w-24 rounded-[var(--radius-card)]" />
          ))}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Surface>
            <SkeletonBar className="h-5 w-32" />
            <SkeletonBar className="mt-4 h-56 w-full" />
          </Surface>
          <Surface>
            <SkeletonBar className="h-5 w-32" />
            <SkeletonBar className="mt-4 h-56 w-full" />
          </Surface>
        </div>
      </Surface>
    </PageContentStack>
  );
}

export function CardSkeleton() {
  return (
    <Surface>
      <SkeletonBar className="h-5 w-32" />
      <SkeletonBar className="mt-3 h-4 w-full max-w-md" />
    </Surface>
  );
}

export function ForbiddenState({ locale }: { locale: Locale }) {
  return (
    <Surface>
      <h1 className="ui-state-title">{t(locale, "error.forbiddenTitle")}</h1>
      <p className="ui-state-body">{t(locale, "error.forbiddenBody")}</p>
      <ButtonLink href="/" layout="full" className="mt-4">
        {t(locale, "error.home")}
      </ButtonLink>
    </Surface>
  );
}

export function NotFoundState({ locale }: { locale: Locale }) {
  return (
    <Surface>
      <h1 className="ui-state-title">{t(locale, "error.notFoundTitle")}</h1>
      <p className="ui-state-body">{t(locale, "error.notFoundBody")}</p>
      <ButtonLink href="/" layout="full" className="mt-4">
        {t(locale, "error.home")}
      </ButtonLink>
    </Surface>
  );
}
