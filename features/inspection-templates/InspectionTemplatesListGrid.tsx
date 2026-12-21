"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { InspectionTemplate } from "@/lib/api/types";
import {
  CreateInspectionTemplateForm,
  EditInspectionTemplateForm,
} from "@/features/inspection-templates/forms/InspectionTemplateForms";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid, type DataGridQuery } from "@/components/ui/DataGrid";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import type { ListInspectionTemplatesQuery } from "@/features/inspection-templates/schemas";

export type InspectionTemplatesListGridModel = {
  rows: InspectionTemplate[];
  totalItems: number;
  listQuery: ListInspectionTemplatesQuery;
};

function writeInspectionTemplatesListUrl(
  pathname: string,
  current: URLSearchParams,
  next: DataGridQuery,
) {
  const params = new URLSearchParams(current.toString());
  if (next.page > 1) params.set("page", String(next.page));
  else params.delete("page");
  params.set("pageSize", String(next.pageSize));
  params.delete("q");
  params.delete("sortBy");
  params.delete("sortOrder");
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function InspectionTemplatesListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: InspectionTemplatesListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rows, totalItems, listQuery } = model;
  const byId = useMemo(
    () => new Map(rows.map((template) => [template.id, template])),
    [rows],
  );

  const query: DataGridQuery = {
    search: "",
    sort: null,
    filters: {},
    page: listQuery.page,
    pageSize: listQuery.pageSize,
  };

  const onQueryChange = useCallback(
    (next: DataGridQuery) => {
      router.replace(
        writeInspectionTemplatesListUrl(pathname, searchParams, next),
      );
    },
    [pathname, router, searchParams],
  );

  return (
    <DataGrid
      locale={locale}
      features={SERVER_LIST_GRID_FEATURES}
      query={query}
      onQueryChange={onQueryChange}
      totalItems={totalItems}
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
        renderForm: (id) => {
          const template = byId.get(id);
          return template ? (
            <EditInspectionTemplateForm
              locale={locale}
              template={template}
              modal
            />
          ) : null;
        },
      }}
      rowIds={rows.map((template) => template.id)}
      mobilePrimaryColumnId="column-1"
      columns={[
        t(locale, "common.code"),
        t(locale, "common.name"),
        t(locale, "admin.inspectionType"),
        t(locale, "admin.defaultTemplate"),
        t(locale, "common.status"),
      ]}
      empty={t(locale, "admin.emptyInspectionTemplates")}
      rows={rows.map((template) => [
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
        <StatusBadge
          key={`${template.id}-s`}
          status={template.status}
          locale={locale}
        />,
      ])}
    />
  );
}
