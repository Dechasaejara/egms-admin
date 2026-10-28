"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

const TERMINAL = new Set(["COMPLETED", "FAILED", "EXPIRED", "CANCELLED"]);

export function ReportJobPoller({
  locale,
  initialStatus,
  reportCode,
  createdAt,
  expiresAt,
  downloadPath,
}: {
  locale: Locale;
  initialStatus?: string;
  reportCode?: string;
  createdAt?: string;
  expiresAt?: string;
  downloadPath: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState((initialStatus ?? "QUEUED").toUpperCase());

  useEffect(() => {
    if (TERMINAL.has(status)) return;
    const timer = window.setInterval(() => router.refresh(), 3000);
    return () => window.clearInterval(timer);
  }, [status, router]);

  useEffect(() => {
    setStatus((initialStatus ?? "QUEUED").toUpperCase());
  }, [initialStatus]);

  const completed = status === "COMPLETED";

  return (
    <div className="card ui-surface-pad">
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={status} locale={locale} />
        {reportCode ? <span className="font-mono text-sm">{reportCode}</span> : null}
      </div>
      <dl className="mt-4 grid gap-2 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-ink-soft">{t(locale, "common.created")}</dt>
          <dd>{createdAt ? formatDate(createdAt, locale) : "—"}</dd>
        </div>
        {expiresAt ? (
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">{t(locale, "reports.expiresAt")}</dt>
            <dd>{formatDate(expiresAt, locale)}</dd>
          </div>
        ) : null}
      </dl>
      {!TERMINAL.has(status) ? (
        <p className="mt-4 text-sm text-ink-soft">{t(locale, "reports.polling")}</p>
      ) : null}
      {completed ? (
        <div className="mt-4">
          <ButtonLink href={downloadPath} variant="primary" layout="full">
            {t(locale, "reports.download")}
          </ButtonLink>
        </div>
      ) : null}
      <div className="mt-4">
        <Link href="/reports" className="text-sm ui-link">
          {t(locale, "reports.backToReports")}
        </Link>
      </div>
    </div>
  );
}

function ButtonLink({
  href,
  children,
  variant,
  layout,
}: {
  href: string;
  children: React.ReactNode;
  variant: "primary";
  layout: "full";
}) {
  return (
    <Link href={href} className={`btn btn-${variant} ${layout === "full" ? "w-full" : ""}`}>
      {children}
    </Link>
  );
}
