import Link from "next/link";
import { DashboardSection } from "@/components/overview/DashboardSection";
import { BilingualName } from "@/components/ui/Bilingual";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { AdminDashboardExtras } from "@/lib/admin-dashboard";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function DashboardLomeRegistryTable({
  locale,
  extras,
}: {
  locale: Locale;
  extras: AdminDashboardExtras;
}) {
  const policies = extras.recentUidPolicies ?? [];
  const batches = extras.failedBatches ?? [];
  const rows =
    policies.length > 0
      ? policies.slice(0, 6).map((item) => ({
          id: item.id,
          primary: item.code ?? item.id.slice(0, 8),
          secondary: (
            <BilingualName key={item.id} en={item.nameEn} am={item.nameAm} locale={locale} />
          ),
          status: item.status,
          date: undefined as string | undefined,
          href: `/uid-policies/${item.id}`,
        }))
      : batches.slice(0, 6).map((item) => ({
          id: item.id,
          primary: item.id.slice(0, 8),
          secondary: item.reason ?? "—",
          status: "FAILED",
          date: undefined,
          href: undefined,
        }));

  if (rows.length === 0) return null;

  return (
    <section className="card dashboard-lome-table-card ui-surface-pad">
      <div className="dashboard-lome-table-head">
        <DashboardSection
          title={t(locale, "overview.recentRegistryTitle")}
          description={t(locale, "overview.recentRegistryDesc")}
        />
        <Link href="/uid-policies" className="ui-link dashboard-lome-view-all">
          {t(locale, "overview.viewAll")}
        </Link>
      </div>
      <div className="table-scroll mt-4">
        <table className="ui-table dashboard-lome-table">
          <thead>
            <tr>
              <th>{t(locale, "common.code")}</th>
              <th>{t(locale, "common.name")}</th>
              <th>{t(locale, "common.status")}</th>
              <th>{t(locale, "common.created")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="font-mono">
                  {row.href ? (
                    <Link href={row.href} className="ui-link">
                      {row.primary}
                    </Link>
                  ) : (
                    row.primary
                  )}
                </td>
                <td>{row.secondary}</td>
                <td>
                  <StatusBadge status={row.status} locale={locale} />
                </td>
                <td className="text-foreground-muted">{formatDate(row.date, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
