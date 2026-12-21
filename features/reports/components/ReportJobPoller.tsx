"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { REPORT_JOB_STATUSES } from "@/features/reports/schemas";
import { t, type Locale } from "@/lib/i18n";

const TERMINAL = new Set<string>(
  REPORT_JOB_STATUSES.filter((status) => status !== "QUEUED"),
);

export function ReportJobPoller({
  locale,
  initialStatus,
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
  const status = (initialStatus ?? "QUEUED").toUpperCase();

  useEffect(() => {
    if (TERMINAL.has(status)) return;
    const timer = window.setInterval(() => router.refresh(), 3000);
    return () => window.clearInterval(timer);
  }, [status, router]);

  const completed = status === "COMPLETED";

  return (
    <div className="grid gap-4">
      {!TERMINAL.has(status) ? (
        <p className="ui-section-desc">{t(locale, "reports.polling")}</p>
      ) : null}
      {completed ? (
        <ButtonLink href={downloadPath} variant="primary" layout="full">
          {t(locale, "reports.download")}
        </ButtonLink>
      ) : null}
      <Link href="/reports" className="ui-link">
        {t(locale, "reports.backToReports")}
      </Link>
    </div>
  );
}
