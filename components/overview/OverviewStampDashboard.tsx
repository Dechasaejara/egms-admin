import Link from "next/link";
import { NavIcon } from "@/components/layout/NavIcon";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { DashboardSection } from "@/components/overview/DashboardSection";
import { OverviewStampDashboardFilters } from "@/components/overview/OverviewStampDashboardFilters";
import { OverviewStampRefreshButton } from "@/components/overview/OverviewStampRefreshButton";
import { OverviewStampStatusChart } from "@/components/overview/OverviewStampStatusChart";
import { SectionFailure } from "@/components/ui/QueryState";
import { iconTileToneAttrs, type ThemeTone } from "@/components/theme";
import { formatQty } from "@/lib/format";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import { ALL_ORGANIZATIONS } from "@/lib/organization-scope";
import {
  loadOverviewStampDashboard,
  overviewStampListHref,
  overviewStampShare,
  parseOverviewStampDomain,
  parseOverviewStampStatus,
  resolveOverviewStampOrganizationId,
  type OverviewStampDomain,
  type OverviewStampDashboardModel,
} from "@/lib/overview-stamp-dashboard";
import { stampListOrganizationParam } from "@/lib/stamp-list-organization.server";
import { queryStampScopeOrganizations } from "@/lib/stamps/scope-organizations";

const KPI_TONES: ThemeTone[] = ["primary", "info", "success", "warn"];

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function Sparkline() {
  return (
    <svg className="dashboard-lome-sparkline" viewBox="0 0 88 32" aria-hidden>
      <path
        d="M0 24 L16 18 L32 22 L48 12 L64 16 L88 8 V32 H0 Z"
        fill="currentColor"
        opacity="0.16"
      />
      <path
        d="M0 24 L16 18 L32 22 L48 12 L64 16 L88 8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type KpiCard = {
  key: string;
  label: string;
  value: number;
  share: number;
  hint: string;
  href: string;
  icon: string;
};

export async function OverviewStampDashboard({
  locale,
  searchParams,
}: {
  locale: Locale;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const domain = parseOverviewStampDomain(firstParam(searchParams.stampsDomain));
  const organizationId = await resolveOverviewStampOrganizationId(searchParams);
  const selectedStatus =
    organizationId === ALL_ORGANIZATIONS
      ? undefined
      : parseOverviewStampStatus(domain, firstParam(searchParams.stampsStatus));

  const organizations = await queryStampScopeOrganizations();
  const organizationParam = stampListOrganizationParam(
    firstParam(searchParams.organizationId),
    organizationId,
  );

  let model: OverviewStampDashboardModel | null = null;
  try {
    model = await loadOverviewStampDashboard({
      organizationId,
      domain,
      selectedStatus,
    });
  } catch {
    model = null;
  }

  return (
    <section className="overview-stamp-dashboard" id="overview-stamp-live-panel">
      <div className="overview-stamp-dashboard-head">
        <DashboardSection
          title={t(locale, "overview.stampLiveTitle")}
          description={t(locale, "overview.stampLiveDescription")}
          className="overview-stamp-dashboard-title"
        />
        <div className="overview-stamp-dashboard-actions">
          <OverviewStampRefreshButton locale={locale} />
          {organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationParam || ALL_ORGANIZATIONS}
              includeAll
              alsoClear={["stampsStatus", "page"]}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )}
        </div>
      </div>

      <OverviewStampDashboardFilters
        locale={locale}
        domain={domain}
        selectedStatus={selectedStatus}
        organizationId={organizationId}
        domainTotals={model?.domainTotals}
        statusRows={model?.rows}
        statusBreakdown={model?.statusBreakdown ?? organizationId !== ALL_ORGANIZATIONS}
      />

      {!model ? (
        <div className="mt-4">
          <SectionFailure locale={locale} message={t(locale, "error.unavailable")} />
        </div>
      ) : (
        <OverviewStampDashboardBody
          locale={locale}
          model={model}
          domain={domain}
          selectedStatus={selectedStatus}
        />
      )}
    </section>
  );
}

function OverviewStampDashboardBody({
  locale,
  model,
  domain,
  selectedStatus,
}: {
  locale: Locale;
  model: OverviewStampDashboardModel;
  domain: OverviewStampDomain;
  selectedStatus?: string;
}) {
  const { organizationId } = model;

  if (!model.statusBreakdown) {
    return <OverviewStampAllOrgsBody locale={locale} model={model} />;
  }

  const visibleRows = selectedStatus
    ? model.rows.filter((row) => row.status === selectedStatus)
    : model.rows.filter((row) => row.count > 0);
  const displayTotal = selectedStatus
    ? (visibleRows[0]?.count ?? 0)
    : model.domainTotal || model.total;
  const listHref = overviewStampListHref({
    organizationId,
    domain,
    status: selectedStatus,
  });
  const domainDenominator = model.domainTotal || model.total || 0;
  const domainIcon =
    domain === "orders" ? "stamp" : domain === "returns" ? "audit" : "inventory";
  const domainHref = overviewStampListHref({ organizationId, domain });

  const kpis: KpiCard[] = selectedStatus
    ? [
        {
          key: "total",
          label: t(locale, "overview.stampLiveTotal"),
          value: model.domainTotal || model.total,
          share: domainDenominator > 0 ? 100 : 0,
          hint: t(locale, "overview.stampLiveStatusesHint", {
            count: String(model.nonZeroStatuses),
          }),
          href: domainHref,
          icon: domainIcon,
        },
        {
          key: selectedStatus,
          label: statusLabel(locale, selectedStatus),
          value: displayTotal,
          share: model.activeShare,
          hint: t(locale, "overview.stampLiveShareHint", {
            share: String(model.activeShare),
          }),
          href: listHref,
          icon: "line",
        },
      ]
    : [
        {
          key: "total",
          label: t(locale, "overview.stampLiveTotal"),
          value: displayTotal,
          share: domainDenominator > 0 ? 100 : 0,
          hint: t(locale, "overview.stampLiveStatusesHint", {
            count: String(model.nonZeroStatuses),
          }),
          href: listHref,
          icon: domainIcon,
        },
        ...visibleRows.slice(0, 3).map((row, index) => {
          const share = overviewStampShare(row.count, domainDenominator);
          return {
            key: row.status,
            label: statusLabel(locale, row.status),
            value: row.count,
            share,
            hint: t(locale, "overview.stampLiveShareHint", { share: String(share) }),
            href: overviewStampListHref({
              organizationId,
              domain,
              status: row.status,
            }),
            icon: index === 0 ? "line" : "stamp",
          };
        }),
      ];

  return (
    <div className="overview-stamp-body">
      <OverviewStampKpiRow locale={locale} kpis={kpis} />

      <OverviewStampStatusChart
        locale={locale}
        rows={selectedStatus ? visibleRows : model.rows}
        selectedStatus={selectedStatus}
        total={displayTotal}
      />

      <div className="overview-stamp-cta card ui-surface-pad">
        <div>
          <p className="ui-section-title">{t(locale, "overview.stampLiveCtaTitle")}</p>
          <p className="ui-section-desc">{t(locale, "overview.stampLiveCtaBody")}</p>
        </div>
        <Link href={listHref} className="btn">
          {t(locale, "overview.stampLiveOpenList")}
        </Link>
      </div>
    </div>
  );
}

function OverviewStampAllOrgsBody({
  locale,
  model,
}: {
  locale: Locale;
  model: OverviewStampDashboardModel;
}) {
  const grandTotal =
    model.domainTotals.inventory +
    model.domainTotals.orders +
    model.domainTotals.returns;
  const domainMeta: {
    domain: OverviewStampDomain;
    icon: string;
  }[] = [
    { domain: "inventory", icon: "inventory" },
    { domain: "orders", icon: "stamp" },
    { domain: "returns", icon: "audit" },
  ];

  const kpis: KpiCard[] = domainMeta.map(({ domain, icon }) => {
    const value = model.domainTotals[domain];
    const share = overviewStampShare(value, grandTotal);
    return {
      key: domain,
      label: t(locale, `overview.stampLiveDomains.${domain}`),
      value,
      share,
      hint: t(locale, "overview.stampLiveOrgsHint", {
        count: String(model.orgCount),
      }),
      href: overviewStampListHref({
        organizationId: model.organizationId,
        domain,
      }),
      icon,
    };
  });

  return (
    <div className="overview-stamp-body">
      <OverviewStampKpiRow locale={locale} kpis={kpis} />
      <div className="overview-stamp-cta card ui-surface-pad">
        <div>
          <p className="ui-section-title">{t(locale, "overview.stampLiveCtaTitle")}</p>
          <p className="ui-section-desc">{t(locale, "overview.stampLiveAllOrgsHint")}</p>
        </div>
      </div>
    </div>
  );
}

function OverviewStampKpiRow({
  locale,
  kpis,
}: {
  locale: Locale;
  kpis: KpiCard[];
}) {
  return (
    <div className="dashboard-lome-kpi-row">
      {kpis.map((kpi, index) => (
        <Link
          key={kpi.key}
          href={kpi.href}
          className="card dashboard-lome-kpi ui-surface-pad card-interactive"
        >
          <div className="dashboard-lome-kpi-top">
            <div
              className="icon-tile dashboard-lome-kpi-icon"
              {...iconTileToneAttrs(KPI_TONES[index % KPI_TONES.length])}
              aria-hidden
            >
              <NavIcon name={kpi.icon} />
            </div>
            <Sparkline />
          </div>
          <p className="ui-section-desc dashboard-lome-kpi-label">{kpi.label}</p>
          <p className="ui-metric-value dashboard-lome-kpi-value overview-stamp-kpi-value">
            <span>{formatQty(kpi.value, locale)}</span>
            <span className="overview-stamp-kpi-pct" aria-label={`${kpi.share}%`}>
              {kpi.share}%
            </span>
          </p>
          <p className="dashboard-lome-kpi-delta">{kpi.hint}</p>
        </Link>
      ))}
    </div>
  );
}
