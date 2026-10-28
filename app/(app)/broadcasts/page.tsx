import Link from "next/link";
import { getBroadcastOptions, listBroadcasts } from "@/lib/api/platform";
import { listOrganizations } from "@/lib/api/organizations";
import { BroadcastComposer } from "@/components/platform/BroadcastComposer";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canManageBroadcasts } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function BroadcastsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canManageBroadcasts(user)) return <ForbiddenState locale={locale} />;

  const { status } = await searchParams;
  const [rows, options, organizations] = await Promise.all([
    query((token) => listBroadcasts(token, status)),
    query((token) => getBroadcastOptions(token)),
    query((token) => listOrganizations(token)),
  ]);
  if (!rows.ok) return <PageFailure locale={locale} error={rows.error} />;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "platform.broadcastsTitle")}
        description={t(locale, "platform.broadcastsBody")}
      />
      <PageListShell>
        {options.ok ? (
          <BroadcastComposer
            locale={locale}
            options={options.data}
            organizations={organizations.ok ? organizations.data : []}
          />
        ) : (
          <PageFailure locale={locale} error={options.error} />
        )}
        <DataGrid
          locale={locale}
          features={{ filters: true, edit: false }}
          viewHref="/broadcasts/{id}"
          rowIds={rows.data.map((row) => row.id)}
          columns={[
            t(locale, "common.name"),
            t(locale, "platform.mode"),
            t(locale, "platform.audience"),
            t(locale, "platform.startsAt"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "platform.emptyBroadcasts")}
          rows={rows.data.map((row) => [
            <Link key={`${row.id}-t`} href={`/broadcasts/${row.id}`} className="ui-link">
              {row.title}
            </Link>,
            row.mode,
            row.audience,
            formatDateTime(row.startsAt, locale),
            <StatusBadge key={`${row.id}-s`} status={row.status} locale={locale} />,
          ])}
        />
      </PageListShell>
    </>
  );
}
