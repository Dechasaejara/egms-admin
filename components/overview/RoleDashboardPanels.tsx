import Link from "next/link";
import { DashboardSection } from "@/components/overview/DashboardSection";
import { BilingualName } from "@/components/ui/Bilingual";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { DashboardAttentionItem, DashboardQueueItem } from "@/lib/role-dashboard";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function DashboardAttentionList({
  locale,
  items,
}: {
  locale: Locale;
  items: DashboardAttentionItem[];
}) {
  if (items.length === 0) return null;

  return (
    <section className="card ui-surface-pad">
      <DashboardSection
        title={t(locale, "overview.attentionTitle")}
        description={t(locale, "overview.attentionDescription")}
      />
      <ul className="mt-5 space-y-3">
        {items.map((item) => (
          <li key={item.key}>
            {item.href ? (
              <Link href={item.href} className="ui-list-row card-interactive">
                <p className="ui-section-title">{item.message}</p>
              </Link>
            ) : (
              <div className="ui-list-row">
                <p className="ui-section-title">{item.message}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DashboardQueueCards({
  locale,
  queues,
}: {
  locale: Locale;
  queues: DashboardQueueItem[];
}) {
  if (queues.length === 0) return null;

  return (
    <section className="card ui-surface-pad">
      <DashboardSection
        title={t(locale, "overview.queues")}
        description={t(locale, "overview.queuesDescription")}
      />
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {queues.map((queue) => (
          <Link
            key={queue.key}
            href={queue.href}
            className="card ui-surface-pad card-interactive card-queue"
          >
            <p className="ui-section-desc">{t(locale, queue.labelKey)}</p>
            <p className="ui-metric-value">{queue.count}</p>
            <p className="ui-section-desc">{t(locale, "overview.queueHint")}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function DashboardRecentOrdersTable({
  locale,
  rows,
}: {
  locale: Locale;
  rows: Array<Record<string, unknown>>;
}) {
  if (rows.length === 0) return null;

  return (
    <section className="card ui-surface-pad">
      <DashboardSection title={t(locale, "overview.recentOrders")} />
      <div className="mt-5 table-scroll">
        <table className="ui-table dashboard-lome-table">
          <thead>
            <tr>
              <th>{t(locale, "common.order")}</th>
              <th>{t(locale, "common.status")}</th>
              <th>{t(locale, "common.created")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const id = String(row.id ?? index);
              const orderNumber = String(row.orderNumber ?? row.number ?? id.slice(0, 8));
              const status = String(row.status ?? "");
              const createdAt = typeof row.createdAt === "string" ? row.createdAt : undefined;
              const href = row.id ? `/stamps/orders/${row.id}` : undefined;
              return (
                <tr key={id}>
                  <td className="font-mono">
                    {href ? (
                      <Link href={href} className="ui-link">
                        {orderNumber}
                      </Link>
                    ) : (
                      orderNumber
                    )}
                  </td>
                  <td>
                    <StatusBadge status={status} locale={locale} />
                  </td>
                  <td>{formatDate(createdAt, locale)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function DashboardMembershipSummary({
  locale,
  payload,
}: {
  locale: Locale;
  payload: Record<string, unknown>;
}) {
  const legalNameEn = typeof payload.legalNameEn === "string" ? payload.legalNameEn : undefined;
  const legalNameAm = typeof payload.legalNameAm === "string" ? payload.legalNameAm : undefined;
  const organizationCode =
    typeof payload.organizationCode === "string" ? payload.organizationCode : undefined;
  const status = typeof payload.status === "string" ? payload.status : undefined;
  const kycStatus = typeof payload.kycStatus === "string" ? payload.kycStatus : undefined;

  if (!legalNameEn && !legalNameAm) return null;

  return (
    <section className="card ui-surface-pad">
      <DashboardSection title={t(locale, "overview.membershipTitle")} />
      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-ink-soft">{t(locale, "common.organization")}</dt>
          <dd className="mt-1">
            <BilingualName en={legalNameEn} am={legalNameAm} locale={locale} />
          </dd>
        </div>
        {organizationCode ? (
          <div>
            <dt className="text-sm text-ink-soft">{t(locale, "common.code")}</dt>
            <dd className="mt-1 font-mono">{organizationCode}</dd>
          </div>
        ) : null}
        {status ? (
          <div>
            <dt className="text-sm text-ink-soft">{t(locale, "common.status")}</dt>
            <dd className="mt-1">
              <StatusBadge status={status} locale={locale} />
            </dd>
          </div>
        ) : null}
        {kycStatus ? (
          <div>
            <dt className="text-sm text-ink-soft">{t(locale, "orgs.submitKyc")}</dt>
            <dd className="mt-1">
              <StatusBadge status={kycStatus} locale={locale} />
            </dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}
