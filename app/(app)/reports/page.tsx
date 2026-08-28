import { listOrganizations } from "@/lib/api/organizations";
import { listProducts } from "@/lib/api/products";
import { listStampOrders, listStamps } from "@/lib/api/stamps";
import { listLicenses } from "@/lib/api/licenses";
import { resolveOrganization } from "@/lib/dal";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

function countsByStatus(rows: { status?: string }[]) {
  const map = new Map<string, number>();
  for (const row of rows) {
    const key = (row.status ?? "UNKNOWN").toUpperCase();
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

export default async function ReportsPage() {
  const locale = await getLocale();
  const { organization } = await resolveOrganization();
  const orgId = organization?.id;
  const empty = { ok: true as const, data: [] };
  const [orgs, products, orders, licenses, stamps] = await Promise.all([
    query((token) => listOrganizations(token)),
    orgId ? query((token) => listProducts(token, orgId)) : Promise.resolve(empty),
    orgId ? query((token) => listStampOrders(token, orgId)) : Promise.resolve(empty),
    orgId ? query((token) => listLicenses(token, orgId)) : Promise.resolve(empty),
    orgId ? query((token) => listStamps(token, orgId)) : Promise.resolve(empty),
  ]);

  const groups = [
    { label: t(locale, "reports.orgs"), result: orgs, scoped: false },
    { label: t(locale, "reports.products"), result: products, scoped: true },
    { label: t(locale, "reports.orders"), result: orders, scoped: true },
    { label: t(locale, "reports.licenses"), result: licenses, scoped: true },
    { label: t(locale, "reports.stamps"), result: stamps, scoped: true },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(locale, "reports.title")}
        description={t(locale, "reports.description")}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {groups.map((group) => (
          <div key={group.label} className="card p-5">
            <p className="text-sm text-ink-soft">{group.label}</p>
            {group.scoped && !organization ? (
              <p className="mt-3 text-sm text-ink-soft">{t(locale, "app.selectOrgBody")}</p>
            ) : group.result.ok ? (
              <>
                <p className="mt-2 text-3xl font-semibold">{group.result.data.length}</p>
                <ul className="mt-3 space-y-2">
                  {countsByStatus(group.result.data).map(([status, count]) => (
                    <li key={status} className="flex items-center justify-between text-sm">
                      <StatusBadge status={status} locale={locale} />
                      <span className="font-mono">{count}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="mt-3">
                <SectionFailure locale={locale} error={group.result.error} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
