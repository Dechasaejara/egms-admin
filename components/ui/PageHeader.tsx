import type { ReactNode } from "react";
import {
  AdminPageHeader,
  HeaderFact as AgencyHeaderFact,
} from "@dechasaejara/react";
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

export function PageHeader({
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
    <>
      {actions}
      {createAction}
      {createLink ? (
        <CreateLink href={createLink.href} layout="full">
          {createLink.label}
        </CreateLink>
      ) : null}
    </>
  ) : null;

  const crumb = breadcrumb ? (
    <PageBreadcrumb locale={locale} current={currentCrumb} segmentLabels={breadcrumbLabels} />
  ) : null;

  const titleNode =
    titleEn || titleAm ? (
      <BilingualName en={titleEn} am={titleAm} locale={locale} />
    ) : (
      title
    );

  const header = (
    <AdminPageHeader
      title={titleNode}
      description={description}
      icon={mark ? <NavIcon name={mark} /> : undefined}
      breadcrumb={crumb}
      status={status ?? undefined}
      meta={meta}
      actions={actionCluster}
      variant={status ? "record" : "list"}
      className={status ? "page-header page-header-record" : "page-header page-header-list"}
    />
  );

  return header;
}

export function HeaderFact({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return <AgencyHeaderFact label={label}>{children}</AgencyHeaderFact>;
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
