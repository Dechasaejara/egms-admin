import type { ReactNode } from "react";
import { headers } from "next/headers";
import { NavIcon } from "@/components/layout/NavIcon";
import { BilingualName } from "@/components/ui/Bilingual";
import { CreateLink } from "@/components/ui/Button";
import { PageBreadcrumb } from "@/components/ui/PageBreadcrumb";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { navIconForPath } from "@/lib/nav";
import type { Locale } from "@/lib/i18n";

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
  const pathname = (await headers()).get("x-pathname") ?? "/";
  const resolvedIcon = icon ?? navIconForPath(pathname);
  const createLink = !createAction ? newButton || action : null;
  const currentCrumb =
    titleEn || titleAm
      ? locale === "am"
        ? titleAm || titleEn
        : titleEn || titleAm
      : title;

  return (
    <header className="page-header page-title flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1">
        {breadcrumb ? (
          <PageBreadcrumb
            locale={locale}
            current={currentCrumb}
            segmentLabels={breadcrumbLabels}
          />
        ) : null}
        <div className="flex items-start gap-3">
          {resolvedIcon ? (
            <span className="page-header-icon" aria-hidden>
              <NavIcon name={resolvedIcon} />
            </span>
          ) : null}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[1.375rem] font-semibold tracking-tight text-ink sm:text-2xl">
                {titleEn || titleAm ? (
                  <BilingualName en={titleEn} am={titleAm} locale={locale} />
                ) : (
                  title
                )}
              </h1>
              {status ? <StatusBadge status={status} locale={locale} /> : null}
            </div>
            {description ? (
              <p className="mt-1 text-sm text-ink-soft">{description}</p>
            ) : null}
            {meta ? (
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
                {meta}
              </div>
            ) : null}
          </div>
        </div>
      </div>
      {createAction || createLink || actions ? (
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-end">
          {actions}
          {createAction}
          {createLink ? (
            <CreateLink href={createLink.href} layout="full">
              {createLink.label}
            </CreateLink>
          ) : null}
        </div>
      ) : null}
    </header>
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
