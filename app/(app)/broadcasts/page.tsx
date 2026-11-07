import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { createBroadcastAction } from "@/lib/actions/platform";
import { getBroadcastOptions, listBroadcasts } from "@/lib/api/platform";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { BroadcastForm } from "@/components/platform/BroadcastForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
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
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
  if (!rows.ok) return <PageFailure locale={locale} error={rows.error} />;

  const orgs = organizations.ok ? organizations.data : [];

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "platform.broadcastsTitle")}
        description={t(locale, "platform.broadcastsBody")}
      />
      <PageListShell>
        {!options.ok ? <SectionFailure locale={locale} error={options.error} /> : null}
        <DataGrid
          locale={locale}
          features={{ ...LIST_GRID_FEATURES, edit: false }}
          exportFilename="egms-broadcasts"
          viewHref="/broadcasts/{id}"
          create={
            options.ok
              ? {
                  label: t(locale, "platform.saveBroadcast"),
                  title: t(locale, "platform.saveBroadcast"),
                  description: t(locale, "platform.broadcastsBody"),
                  form: (
                    <BroadcastForm
                      locale={locale}
                      options={options.data}
                      organizations={orgs}
                      action={createBroadcastAction}
                      submitLabel={t(locale, "platform.saveBroadcast")}
                      allowPublish
                    />
                  ),
                }
              : undefined
          }
          rowIds={rows.data.map((row) => row.id)}
          searchValues={rows.data.map((row) =>
            [row.title, row.mode, row.audience, row.status, row.message].filter(Boolean).join(" "),
          )}
          columns={[
            t(locale, "common.name"),
            t(locale, "platform.mode"),
            t(locale, "platform.audience"),
            t(locale, "platform.startsAt"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "platform.emptyBroadcasts")}
          rows={rows.data.map((row) => [
            row.title,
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
