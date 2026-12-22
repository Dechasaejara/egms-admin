import Link from "next/link";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Inline,
  PageStat,
  Sparkline,
  Stack,
  Tag,
} from "@dechasaejara/react";
import { NavIcon } from "@/components/layout/NavIcon";
import { ButtonLink } from "@/components/ui/Button";
import { Surface } from "@/components/ui/Card";
import { PageColQuarter, PageGrid } from "@/components/ui/LayoutGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { OverviewStampDashboardFilters } from "@/features/overview/stamp/OverviewStampDashboardFilters";
import { OverviewStampRefreshButton } from "@/features/overview/stamp/OverviewStampRefreshButton";
import { OverviewStampStatusChart } from "@/features/overview/stamp/OverviewStampStatusChart";
import { SectionFailure } from "@/components/ui/QueryState";
import { formatQty } from "@/lib/format";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import { ALL_ORGANIZATIONS } from "@/lib/organization-scope";
import {
  parseOverviewStampDomain,
  parseOverviewStampStatus,
  type OverviewStampDomain,
} from "@/features/overview/schemas";
import {
  loadOverviewStampDashboard,
  overviewStampListHref,
  overviewStampShare,
  resolveOverviewStampOrganizationId,
  type OverviewStampDashboardModel,
} from "@/features/overview/overview-stamp-dashboard";
import { stampListOrganizationParam } from "@/lib/stamp-list-organization.server";
import { queryStampScopeOrganizations } from "@/lib/stamps/scope-organizations";

type TagTone = "green" | "amber" | "blue" | "neutral";
type SparkTone = "primary" | "success" | "warning";

const KPI_TONES: Array<{ tag: TagTone; icon?: "success" | "warning"; spark: SparkTone }> = [
  { tag: "blue", spark: "primary" },
  { tag: "blue", spark: "primary" },
  { tag: "green", icon: "success", spark: "success" },
  { tag: "amber", icon: "warning", spark: "warning" },
];

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function sparkValues(seed: number) {
  const base = Math.max(4, Math.round(Math.log10(Math.max(seed, 1) + 1) * 10));
  return Array.from({ length: 10 }, (_, i) => {
    const wave = ((i * 17 + seed) % 9) - 4;
    return Math.max(1, base + wave + (i % 3));
  });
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
    organizationId === ALL_ORGANIZATIONS && domain !== "inventory"
      ? undefined
      : parseOverviewStampStatus(domain, firstParam(searchParams.stampsStatus));

  const [organizations, modelResult] = await Promise.all([
    queryStampScopeOrganizations(),
    loadOverviewStampDashboard({
      organizationId,
      domain,
      selectedStatus,
    }).then(
      (model) => ({ ok: true as const, model }),
      () => ({ ok: false as const, model: null }),
    ),
  ]);
  const organizationParam = stampListOrganizationParam(
    firstParam(searchParams.organizationId),
    organizationId,
  );
  const model: OverviewStampDashboardModel | null = modelResult.ok
    ? modelResult.model
    : null;

  return (
    <section className="overview-stamp-dashboard" id="overview-stamp-live-panel">
      <div className="overview-stamp-dashboard-head">
        <CardHeader className="overview-stamp-dashboard-title">
          <CardTitle>{t(locale, "overview.stampLiveTitle")}</CardTitle>
          <CardDescription>{t(locale, "overview.stampLiveDescription")}</CardDescription>
        </CardHeader>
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

      <Stack gap="lg">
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
          <SectionFailure locale={locale} message={t(locale, "error.unavailable")} />
        ) : (
          <OverviewStampDashboardBody
            locale={locale}
            model={model}
            domain={domain}
            selectedStatus={selectedStatus}
          />
        )}
      </Stack>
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

      <Surface className="overview-stamp-cta">
        <div>
          <p className="ui-section-title">{t(locale, "overview.stampLiveCtaTitle")}</p>
          <p className="ui-section-desc">{t(locale, "overview.stampLiveCtaBody")}</p>
        </div>
        <ButtonLink href={listHref}>{t(locale, "overview.stampLiveOpenList")}</ButtonLink>
      </Surface>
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
      <Surface className="overview-stamp-cta">
        <div>
          <p className="ui-section-title">{t(locale, "overview.stampLiveCtaTitle")}</p>
          <p className="ui-section-desc">{t(locale, "overview.stampLiveAllOrgsHint")}</p>
        </div>
      </Surface>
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
    <PageGrid gap="md" className="egms-metric-strip">
      {kpis.map((kpi, index) => {
        const tone = KPI_TONES[index % KPI_TONES.length];
        const iconClass = tone.icon
          ? `mehbub-kpi-icon mehbub-kpi-icon--${tone.icon}`
          : "mehbub-kpi-icon";
        return (
          <PageColQuarter key={kpi.key}>
          <Card asChild variant="outlined" padding="md" interactive>
            <Link href={kpi.href} className="egms-dashboard-kpi-link">
              <Inline gap="sm" align="start" justify="between">
                <Stack gap="xs">
                  <PageStat
                    label={kpi.label}
                    value={
                      <span className="overview-stamp-kpi-value">
                        <span>{formatQty(kpi.value, locale)}</span>
                        <span className="overview-stamp-kpi-pct" aria-label={`${kpi.share}%`}>
                          {kpi.share}%
                        </span>
                      </span>
                    }
                  />
                  <Tag size="sm" tone={tone.tag}>
                    {kpi.hint}
                  </Tag>
                </Stack>
                <span className={iconClass} aria-hidden>
                  <NavIcon name={kpi.icon} />
                </span>
              </Inline>
              <div className="egms-dashboard-spark">
                <Sparkline
                  values={sparkValues(kpi.value)}
                  tone={tone.spark}
                  height={44}
                  ariaLabel={kpi.label}
                />
              </div>
            </Link>
          </Card>
          </PageColQuarter>
        );
      })}
    </PageGrid>
  );
}
