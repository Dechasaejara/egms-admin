import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listInspectionTemplates } from "@/lib/api/inspection-templates";
import {
  CreateInspectionTemplateForm,
  EditInspectionTemplateForm,
} from "@/components/forms/InspectionTemplateForms";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function InspectionTemplatesPage() {
  const { locale } = await loadPageBootstrap();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const templates = await query((token) => listInspectionTemplates(token));
  if (!templates.ok) {
    return <PageFailure locale={locale} error={templates.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.inspectionTemplatesTitle")}
        description={t(locale, "admin.inspectionTemplatesBody")}
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          exportFilename="egms-inspection-templates"
          create={{
            label: t(locale, "admin.newInspectionTemplate"),
            title: t(locale, "admin.newInspectionTemplate"),
            description: t(locale, "admin.inspectionTemplatesBody"),
            form: <CreateInspectionTemplateForm locale={locale} modal />,
          }}
          edit={{
            title: t(locale, "admin.editInspectionTemplate"),
            description: t(locale, "admin.inspectionTemplatesBody"),
            forms: Object.fromEntries(
              templates.data.map((template) => [
                template.id,
                <EditInspectionTemplateForm
                  key={template.id}
                  locale={locale}
                  template={template}
                  modal
                />,
              ]),
            ),
          }}
          rowIds={templates.data.map((template) => template.id)}
          mobilePrimaryColumnId="column-1"
          columns={[
            t(locale, "common.code"),
            t(locale, "common.name"),
            t(locale, "admin.inspectionType"),
            t(locale, "admin.defaultTemplate"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "admin.emptyInspectionTemplates")}
          rows={templates.data.map((template) => [
            <span key={`${template.id}-c`} className="font-mono">
              {template.code ?? template.id.slice(0, 8)}
            </span>,
            <BilingualName
              key={`${template.id}-n`}
              en={template.nameEn}
              am={template.nameAm}
              locale={locale}
            />,
            titleCase(String(template.inspectionType)),
            template.isDefault ? t(locale, "admin.defaultTemplateYes") : "—",
            <StatusBadge key={`${template.id}-s`} status={template.status} locale={locale} />,
          ])}
          searchValues={templates.data.map((template) =>
            [
              template.code,
              template.nameEn,
              template.nameAm,
              template.inspectionType,
              template.status,
            ]
              .filter(Boolean)
              .join(" "),
          )}
        />
      </PageListShell>
    </>
  );
}
