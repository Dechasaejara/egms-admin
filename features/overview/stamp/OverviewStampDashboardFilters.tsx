"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { TabRail } from "@/components/ui/TabRail";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import {
  OVERVIEW_STAMP_DOMAINS,
  overviewStampStatuses,
  type OverviewStampDomain,
} from "@/features/overview/schemas";
import type { OverviewStampStatusCount } from "@/features/overview/overview-stamp-dashboard-params";

function hrefFor(
  pathname: string,
  searchParams: URLSearchParams,
  patch: Record<string, string | null>,
) {
  const next = new URLSearchParams(searchParams.toString());
  for (const [key, value] of Object.entries(patch)) {
    if (!value) next.delete(key);
    else next.set(key, value);
  }
  const qs = next.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

const DOMAIN_ICONS: Record<OverviewStampDomain, string> = {
  inventory: "inventory",
  orders: "stamp",
  returns: "audit",
};

function OverviewStampDashboardFiltersInner({
  locale,
  domain,
  selectedStatus,
  organizationId,
  domainTotals,
  statusRows,
  statusBreakdown,
}: {
  locale: Locale;
  domain: OverviewStampDomain;
  selectedStatus?: string;
  organizationId?: string;
  domainTotals?: Record<OverviewStampDomain, number>;
  statusRows?: OverviewStampStatusCount[];
  statusBreakdown: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const org = organizationId ?? searchParams.get("organizationId");
  const statuses = overviewStampStatuses(domain);
  const countByStatus = new Map(
    (statusRows ?? []).map((row) => [row.status, row.count]),
  );

  const domainTabs = OVERVIEW_STAMP_DOMAINS.map((item) => ({
    id: item,
    label: t(locale, `overview.stampLiveDomains.${item}`),
    count: domainTotals?.[item] ?? null,
    icon: DOMAIN_ICONS[item],
    href: hrefFor(pathname, searchParams, {
      stampsDomain: item,
      stampsStatus: null,
      organizationId: org,
    }),
    panelId: "overview-stamp-live-panel",
  }));

  return (
    <div className="overview-stamp-filters">
      <TabRail
        activeId={domain}
        items={domainTabs}
        ariaLabel={t(locale, "overview.stampLiveDomainNav")}
        variant="page-list"
      />

      {statusBreakdown ? (
        <div
          className="overview-stamp-status-rail"
          role="navigation"
          aria-label={t(locale, "overview.stampLiveStatus")}
        >
          <Link
            href={hrefFor(pathname, searchParams, {
              stampsStatus: null,
              stampsDomain: domain,
              organizationId: org,
            })}
            className={
              !selectedStatus
                ? "overview-stamp-chip overview-stamp-chip--active"
                : "overview-stamp-chip"
            }
            aria-current={!selectedStatus ? "page" : undefined}
          >
            <span>{t(locale, "common.all")}</span>
          </Link>
          {statuses.map((status) => {
            const count = countByStatus.get(status);
            const active = selectedStatus === status;
            return (
              <Link
                key={status}
                href={hrefFor(pathname, searchParams, {
                  stampsStatus: status,
                  stampsDomain: domain,
                  organizationId: org,
                })}
                className={
                  active
                    ? "overview-stamp-chip overview-stamp-chip--active"
                    : "overview-stamp-chip"
                }
                aria-current={active ? "page" : undefined}
              >
                <span>{statusLabel(locale, status)}</span>
                {count != null ? (
                  <span className="overview-stamp-chip-count">{count}</span>
                ) : null}
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="overview-stamp-all-orgs-hint ui-section-desc">
          {t(locale, "overview.stampLiveAllOrgsHint")}
        </p>
      )}
    </div>
  );
}

export function OverviewStampDashboardFilters(
  props: Parameters<typeof OverviewStampDashboardFiltersInner>[0],
) {
  return (
    <Suspense fallback={<div className="overview-stamp-filters" aria-hidden />}>
      <OverviewStampDashboardFiltersInner {...props} />
    </Suspense>
  );
}
