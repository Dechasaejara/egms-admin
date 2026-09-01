import { rollbackConfigAction } from "@/lib/actions/admin";
import { listConfigRevisions } from "@/lib/api/admin";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { Button } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { requireAdminPage } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function ConfigRevisionPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const { key: rawKey } = await params;
  const key = decodeURIComponent(rawKey);
  const revisions = await query((token) => listConfigRevisions(token, key));
  if (!revisions.ok) {
    return <PageFailure locale={locale} error={revisions.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={key}
        description={t(locale, "admin.revisions")}
      />
      {revisions.data.length === 0 ? (
        <p className="text-sm text-ink-soft">{t(locale, "admin.noRevisions")}</p>
      ) : (
        <DataGrid
          locale={locale}
          features={{ filters: true }}
          rowIds={revisions.data.map((item) => String(item.id ?? item.version))}
          columns={[
            t(locale, "common.number"),
            t(locale, "admin.configValue"),
            t(locale, "common.created"),
            t(locale, "grid.actions"),
          ]}
          empty={t(locale, "admin.noRevisions")}
          rows={revisions.data.map((item) => [
            item.version,
            <span key={`${item.version}-v`} className="font-mono text-xs">
              {item.value &&
              typeof item.value === "object" &&
              "redacted" in item.value &&
              (item.value as { redacted?: boolean }).redacted
                ? t(locale, "admin.redacted")
                : JSON.stringify(item.value)}
            </span>,
            formatDate(item.createdAt, locale),
            <ConfirmForm
              key={`${item.version}-r`}
              locale={locale}
              action={rollbackConfigAction.bind(null, key, item.version)}
            >
              <Button type="submit" variant="ghost">
                {t(locale, "admin.rollback")}
              </Button>
            </ConfirmForm>,
          ])}
        />
      )}
    </>
  );
}
