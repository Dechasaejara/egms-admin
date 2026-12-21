"use client";

import { useCallback, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  DataGrid as AgencyDataGrid,
  type DataGridColumn,
  type DataGridFeatures,
  type DataGridProps as AgencyDataGridProps,
  type DataGridServerPagination,
} from "@dechasaejara/react";
import { CreateModal, FormModal } from "@/components/ui/CreateModal";
import type { Locale } from "@/lib/i18n";
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from "@/lib/list-pagination";
import type { DataGridCreate, DataGridEdit } from "./types";

export type {
  DataGridColumn,
  DataGridFeatures,
  DataGridQuery,
  DataGridServerPagination,
  DataGridSort,
} from "./types";
export type { DataGridCreate, DataGridEdit } from "./types";

export type DataGridProps = {
  columns: Array<string | DataGridColumn>;
  rows: ReactNode[][];
  empty: string;
  locale: Locale;
  features?: DataGridFeatures;
  rowIds?: string[];
  selectedRowIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  searchValues?: string[];
  sortValues?: Array<Record<string, string | number | null | undefined>>;
  initialPageSize?: number;
  pageSizeOptions?: number[];
  serverPagination?: DataGridServerPagination;
  exportFilename?: string;
  toolbar?: ReactNode;
  bulkActions?: ReactNode;
  onRefresh?: () => void;
  loading?: boolean;
  resetFiltersNonce?: number;
  noResults?: string;
  caption?: string;
  onRowClick?: (id: string) => void;
  rowHref?: string;
  viewHref?: string;
  editHref?: string;
  edit?: DataGridEdit;
  create?: DataGridCreate;
} & Pick<
  AgencyDataGridProps,
  | "query"
  | "onQueryChange"
  | "totalItems"
  | "onServerPageChange"
  | "onEditRow"
  | "density"
  | "defaultDensity"
  | "onDensityChange"
  | "showDensityToggle"
  | "mobileView"
  | "mobileBreakpoint"
  | "mobilePrimaryColumnId"
>;

export function DataGrid({
  locale,
  create,
  edit,
  onEditRow,
  createAction: createActionProp,
  initialPageSize = DEFAULT_PAGE_SIZE,
  pageSizeOptions = [...PAGE_SIZE_OPTIONS],
  density = "comfortable",
  showDensityToggle = false,
  mobileView = "cards",
  mobileBreakpoint = 767,
  ...props
}: DataGridProps & { createAction?: ReactNode }) {
  const [editId, setEditId] = useState<string | null>(null);

  const handleEditRow = useCallback(
    (id: string) => {
      if (edit?.renderForm || edit?.forms?.[id]) {
        setEditId(id);
        return;
      }
      onEditRow?.(id);
    },
    [edit, onEditRow],
  );

  const createAction =
    createActionProp ??
    (create ? (
      <CreateModal
        locale={locale}
        label={create.label}
        title={create.title}
        description={create.description}
        compact
      >
        {create.form}
      </CreateModal>
    ) : undefined);

  const editForm =
    edit && editId
      ? (edit.renderForm?.(editId) ?? edit.forms?.[editId] ?? null)
      : null;

  return (
    <>
      <AgencyDataGrid
        {...props}
        density={density}
        showDensityToggle={showDensityToggle}
        mobileView={mobileView}
        mobileBreakpoint={mobileBreakpoint}
        initialPageSize={initialPageSize}
        pageSizeOptions={pageSizeOptions}
        createAction={createAction}
        onEditRow={edit || onEditRow ? handleEditRow : undefined}
        linkComponent={Link}
      />
      {edit && editId && editForm ? (
        <FormModal
          locale={locale}
          open={Boolean(editId)}
          onClose={() => setEditId(null)}
          title={edit.title}
          description={edit.description}
          size="lg"
        >
          {editForm}
        </FormModal>
      ) : null}
    </>
  );
}

export const DataTable = DataGrid;
