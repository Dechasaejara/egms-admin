import type { ReactNode } from "react";
import { NavIcon } from "@/components/layout/NavIcon";
import { BilingualName } from "@/components/ui/Bilingual";
import { CreateLink } from "@/components/ui/Button";
import { PageBreadcrumb } from "@/components/ui/PageBreadcrumb";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { t, type Locale } from "@/lib/i18n";

export type PageNewButton = {
  href: string;
  label: string;
};

export async function PageHeader({
  title,
  titleEn,
  titleAm,
  locale,
  description,
  status,
  meta,
  icon,
  newButton,
  createAction,
  action,
  actions,
  banner,
  breadcrumb = true,
  breadcrumbLabels,
}: {
  title?: string;
  titleEn?: string;
  titleAm?: string;
  locale?: Locale;
  description?: string;
  status?: string | null;
  meta?: ReactNode;
  icon?: string;
  newButton?: PageNewButton | false | null;
  createAction?: ReactNode;
  action?: PageNewButton;
  actions?: ReactNode;
  banner?: ReactNode;
  breadcrumb?: boolean;
  breadcrumbLabels?: Record<string, string>;
}) {
  const createLink = !createAction ? newButton || action : null;
  const mark = icon ?? (status ? "record" : undefined);
  const currentCrumb =
    titleEn || titleAm
      ? locale === "am"
        ? titleAm || titleEn
        : titleEn || titleAm
      : title;
  const hasActions = Boolean(createAction || createLink || actions);
  const actionCluster = hasActions ? (
    <div className="page-header-actions">
      {actions}
      {createAction}
      {createLink ? (
        <CreateLink href={createLink.href} layout="full">
          {createLink.label}
        </CreateLink>
      ) : null}
    </div>
  ) : null;

  const crumb = breadcrumb ? (
    <PageBreadcrumb locale={locale} current={currentCrumb} segmentLabels={breadcrumbLabels} />
  ) : null;

  const header = (
    <header
      className={`page-header ${status ? "page-header-record" : "page-header-list"}${banner ? " page-header-hero" : ""}`}
    >
      {banner ? (
        <div className="page-header-hero-main">
          <div className="page-header-heading">
            {mark ? (
              <span className="icon-tile page-header-icon" aria-hidden>
                <NavIcon name={mark} />
              </span>
            ) : null}
            <div className="page-header-heading-copy">
              <h1 className="page-header-title">
                {titleEn || titleAm ? (
                  <BilingualName en={titleEn} am={titleAm} locale={locale} />
                ) : (
                  title
                )}
              </h1>
            </div>
            {status ? <HeaderStatus status={status} locale={locale} /> : null}
          </div>
          {description ? <p className="page-header-description">{description}</p> : null}
          {status && meta ? <div className="page-header-meta ui-page-meta">{meta}</div> : null}
        </div>
      ) : (
        <div className="page-header-copy">
          {crumb}
          <div className="page-header-heading">
            {mark ? (
              <span className="icon-tile page-header-icon" aria-hidden>
                <NavIcon name={mark} />
              </span>
            ) : null}
            <h1 className="page-header-title">
              {titleEn || titleAm ? (
                <BilingualName en={titleEn} am={titleAm} locale={locale} />
              ) : (
                title
              )}
            </h1>
          </div>
          {description ? <p className="page-header-description">{description}</p> : null}
        </div>
      )}
      {banner}
      {!banner && status ? (
        <div className="page-header-side">
          <div className="page-header-pills">
            <HeaderStatus status={status} locale={locale} />
            {meta}
          </div>
          {actionCluster}
        </div>
      ) : null}
      {!status && (meta || actionCluster) ? (
        <div className="page-header-side">
          {meta ? <div className="page-header-meta ui-page-meta">{meta}</div> : null}
          {actionCluster}
        </div>
      ) : banner ? (
        actionCluster
      ) : null}
    </header>
  );

  if (!banner) return header;

  return (
    <div className="page-header-stack">
      {crumb}
      {header}
    </div>
  );
}

export function HeaderFact({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="page-header-fact">
      <span className="page-header-fact-label">{label}</span>
      <span className="page-header-fact-value">{children}</span>
    </div>
  );
}

function HeaderStatus({
  status,
  locale,
}: {
  status: string;
  locale?: Locale;
}) {
  const lang = locale ?? "en";
  return (
    <div className="page-header-status">
      <span className="page-header-status-label">{t(lang, "common.status")}</span>
      <StatusBadge status={status} locale={lang} />
    </div>
  );
}

export function StatusRail({
  steps,
  current,
  locale,
}: {
  steps: string[];
  current?: string | null;
  locale?: Locale;
}) {
  const active = (current ?? "").toUpperCase();
  const index = steps.findIndex((step) => step === active);
  return (
    <ol className="status-rail" aria-label="workflow">
      {steps.map((step, stepIndex) => (
        <li key={step} className="flex items-center gap-2">
          {stepIndex > 0 ? <span className="status-rail-sep" aria-hidden>—</span> : null}
          <span
            className="status-rail-step"
            data-current={stepIndex <= index || step === active ? "true" : "false"}
          >
            <StatusBadge status={step} locale={locale} />
          </span>
        </li>
      ))}
    </ol>
  );
}
