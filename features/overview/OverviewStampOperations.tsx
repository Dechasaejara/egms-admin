"use client";

import Link from "next/link";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ProgressIndicator,
  Stack,
} from "@dechasaejara/react";
import { AnimatedCounter } from "@/features/overview/AnimatedCounter";
import type { OverviewStampOperation } from "@/features/overview/overview-layout";
import { t, type Locale } from "@/lib/i18n";

export function OverviewStampOperations({
  locale,
  operations,
  total,
}: {
  locale: Locale;
  operations: OverviewStampOperation[];
  total: number;
}) {
  if (operations.length === 0 || total <= 0) return null;

  return (
    <Card
      variant="outlined"
      padding="md"
      className="egms-overview-animate egms-overview-ops-card"
      style={{ ["--stagger" as string]: "280ms" }}
    >
      <CardHeader>
        <CardTitle>{t(locale, "overview.stampOpsTitle")}</CardTitle>
        <CardDescription>{t(locale, "overview.stampOpsDescription")}</CardDescription>
      </CardHeader>
      <p className="egms-overview-ops-total">
        <AnimatedCounter value={total} locale={locale} />
        <span className="egms-overview-ops-total-label">
          {t(locale, "overview.stampOpsTotal")}
        </span>
      </p>
      <Stack gap="md" className="egms-overview-ops-list">
        {operations.map((row, index) => (
          <Link
            key={row.domain}
            href={row.href}
            className="egms-overview-ops-row egms-overview-bar-animate"
            style={{ ["--stagger" as string]: `${320 + index * 60}ms` }}
          >
            <div className="egms-overview-ops-row-head">
              <span className="egms-overview-ops-label">
                {t(locale, `overview.stampLiveDomains.${row.domain}`)}
              </span>
              <span className="egms-overview-ops-value">
                <AnimatedCounter value={row.count} locale={locale} />
                <span className="egms-overview-ops-share">{row.share}%</span>
              </span>
            </div>
            <ProgressIndicator
              value={row.share}
              max={100}
              label={t(locale, `overview.stampLiveDomains.${row.domain}`)}
              className="egms-overview-ops-progress"
            />
          </Link>
        ))}
      </Stack>
    </Card>
  );
}
