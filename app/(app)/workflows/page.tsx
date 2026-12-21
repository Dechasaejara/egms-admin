import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { CreateWorkflowForm } from "@/components/forms/CreateWorkflowForm";
import { listWorkflowInstances, listWorkflows } from "@/lib/api/admin";
import { DataGrid } from "@/components/ui/DataGrid";
import { ListSection, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function WorkflowsPage() {
  const { locale } = await loadPageBootstrap();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const [workflows, instances] = await Promise.all([
    query((token) => listWorkflows(token)),
    query((token) => listWorkflowInstances(token)),
  ]);
  if (!workflows.ok) {
    return <PageFailure locale={locale} error={workflows.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.workflowsTitle")}
        description={t(locale, "admin.workflowsBody")}
      />
      <PageListShell>
      <DataGrid
        locale={locale}
        features={LIST_GRID_FEATURES}
        mobilePrimaryColumnId="column-1"
        rowIds={workflows.data.map((item) => item.id ?? item.code)}
        create={{
          label: t(locale, "common.add"),
          title: t(locale, "admin.workflowsTitle"),
          description: t(locale, "admin.workflowsBody"),
          form: <CreateWorkflowForm locale={locale} modal />,
        }}
        columns={[
          t(locale, "common.code"),
          t(locale, "common.name"),
          t(locale, "admin.entityType"),
          t(locale, "admin.active"),
        ]}
        empty={t(locale, "admin.emptyWorkflows")}
        rows={workflows.data.map((item) => [
          <span key={`${item.code}-c`} className="font-mono">
            {item.code}
          </span>,
          item.name,
          item.entityType,
          item.isActive ? t(locale, "admin.active") : "—",
        ])}
      />
      <ListSection title={t(locale, "admin.instances")}>
        {instances.ok ? (
          <DataGrid
            locale={locale}
            features={LIST_GRID_FEATURES}
            rowIds={instances.data.map((item) => item.id)}
            columns={[
              t(locale, "common.code"),
              t(locale, "admin.entityType"),
              t(locale, "common.status"),
              t(locale, "common.created"),
            ]}
            empty={t(locale, "admin.emptyInstances")}
            rows={instances.data.map((item) => [
              item.workflowCode ?? item.id,
              item.entityType ?? "—",
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
              formatDate(item.createdAt, locale),
            ])}
          />
        ) : (
          <SectionFailure locale={locale} error={instances.error} />
        )}
      </ListSection>
      </PageListShell>
    </>
  );
}
