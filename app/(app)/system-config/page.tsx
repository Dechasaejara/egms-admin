import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listSystemConfig } from "@/lib/api/admin";
import { CreateSystemConfigForm } from "@/components/forms/CreateSystemConfigForm";
import { EditSystemConfigForm } from "@/components/forms/EditSystemConfigForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { formatConfigValue } from "@/lib/system-config";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function SystemConfigPage() {
  const { locale } = await loadPageBootstrap();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const configs = await query((token) => listSystemConfig(token));
  if (!configs.ok) {
    return <PageFailure locale={locale} error={configs.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.configTitle")}
        description={t(locale, "admin.configBody")}
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          create={{
            label: t(locale, "admin.newConfig"),
            title: t(locale, "admin.newConfig"),
            description: t(locale, "admin.configBody"),
            form: <CreateSystemConfigForm locale={locale} />,
          }}
          edit={{
            title: t(locale, "admin.editConfigTitle"),
            description: t(locale, "admin.editConfigBody"),
            forms: Object.fromEntries(
              configs.data.map((config) => [
                config.key,
                <EditSystemConfigForm
                  key={config.key}
                  locale={locale}
                  config={config}
                  modal
                />,
              ]),
            ),
          }}
          rowIds={configs.data.map((item) => item.key)}
          viewHref="/system-config/{id}"
          searchValues={configs.data.map((item) =>
            [item.key, item.environment, item.description, formatConfigValue(item, locale)]
              .filter(Boolean)
              .join(" "),
          )}
          columns={[
            t(locale, "admin.configKey"),
            t(locale, "admin.configValue"),
            t(locale, "admin.environment"),
            t(locale, "admin.sensitive"),
          ]}
          empty={t(locale, "admin.emptyConfig")}
          rows={configs.data.map((item) => [
            <span key={`${item.key}-k`} className="font-mono font-medium">
              {item.key}
            </span>,
            <span key={`${item.key}-v`} className="text-sm">
              {formatConfigValue(item, locale)}
            </span>,
            item.environment ?? "default",
            item.isSensitive ? t(locale, "admin.sensitive") : "—",
          ])}
        />
      </PageListShell>
    </>
  );
}
