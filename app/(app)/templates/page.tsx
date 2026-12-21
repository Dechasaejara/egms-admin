import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listAdminReference, listNotificationTemplates } from "@/lib/api/admin";
import { getShellLanguages } from "@/lib/app-shell-data";
import { CreateTemplateForm } from "@/components/forms/CreateTemplateForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function TemplatesPage() {
  const { locale } = await loadPageBootstrap();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const [templates, adminLanguages] = await Promise.all([
    query((token) => listNotificationTemplates(token)),
    query((token) => listAdminReference(token, "languages")),
  ]);
  if (!templates.ok) {
    return <PageFailure locale={locale} error={templates.error} />;
  }

  const languages = adminLanguages.ok
    ? adminLanguages
    : { ok: true as const, data: await getShellLanguages() };

  return (
    <>
      <PageHeader
        title={t(locale, "admin.templatesTitle")}
        description={t(locale, "admin.templatesBody")}
        locale={locale}
      />
      <PageListShell>
      <DataGrid
        locale={locale}
        features={LIST_GRID_FEATURES}
        create={{
          label: t(locale, "admin.newTemplate"),
          title: t(locale, "admin.newTemplate"),
          description: t(locale, "admin.templatesBody"),
          form: <CreateTemplateForm locale={locale} languages={languages} />,
        }}
        rowIds={templates.data.map((item) => item.id ?? `${item.code}-${item.languageId}`)}
        mobilePrimaryColumnId="column-1"
        columns={[
          t(locale, "common.code"),
          t(locale, "common.name"),
          t(locale, "admin.channel"),
          t(locale, "admin.languageId"),
          t(locale, "common.status"),
        ]}
        empty={t(locale, "admin.emptyTemplates")}
        rows={templates.data.map((item) => [
          <span key={`${item.code}-c`} className="font-mono">
            {item.code}
          </span>,
          item.name,
          item.channel,
          item.languageId,
          <StatusBadge key={`${item.code}-s`} status={item.status} locale={locale} />,
        ])}
      />
      </PageListShell>
    </>
  );

}
