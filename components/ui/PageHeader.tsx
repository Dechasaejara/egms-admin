import type { ReactNode } from "react";
import Link from "next/link";
import { BilingualName } from "@/components/ui/Bilingual";
import { PageBreadcrumb } from "@/components/ui/PageBreadcrumb";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { Locale } from "@/lib/i18n";

export type PageNewButton = {
  href: string;
  label: string;
};

function PlusIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function PageHeader({
  title,
  titleEn,
  titleAm,
  locale,
  description,
  status,
  meta,
  newButton,
  action,
  actions,
  breadcrumb = true,
}: {
  title?: string;
  titleEn?: string;
  titleAm?: string;
  locale?: Locale;
  description?: string;
  status?: string | null;
  meta?: ReactNode;
  newButton?: PageNewButton | false | null;
  action?: PageNewButton;
  actions?: ReactNode;
  breadcrumb?: boolean;
}) {
  const create = newButton || action;
  const currentCrumb =
    titleEn || titleAm
      ? locale === "am"
        ? titleAm || titleEn
        : titleEn || titleAm
      : title;

  return (
    <div className="page-title flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
      <div className="min-w-0">
        {breadcrumb ? (
          <PageBreadcrumb locale={locale} current={currentCrumb} />
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {titleEn || titleAm ? (
              <BilingualName en={titleEn} am={titleAm} locale={locale} />
            ) : (
              title
            )}
          </h1>
          {status ? <StatusBadge status={status} locale={locale} /> : null}
        </div>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm text-ink-soft">{description}</p>
        ) : null}
        {meta ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
            {meta}
          </div>
        ) : null}
      </div>
      {create || actions ? (
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-end">
          {actions}
          {create ? (
            <Link href={create.href} className="btn btn-primary w-full sm:w-auto">
              <PlusIcon />
              {create.label}
            </Link>
          ) : null}
        </div>
      ) : null}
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
