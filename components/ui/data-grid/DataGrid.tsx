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
import type { DataGridCreate, DataGridEdit } from "./types";

export type { DataGridColumn, DataGridFeatures, DataGridServerPagination };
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
  "query" | "onQueryChange" | "totalItems" | "onServerPageChange" | "onEditRow"
>;

export function DataGrid({
  locale,
  create,
  edit,
  onEditRow,
  createAction: createActionProp,
  ...props
}: DataGridProps & { createAction?: ReactNode }) {
  const [editId, setEditId] = useState<string | null>(null);

  const handleEditRow = useCallback(
    (id: string) => {
      if (edit?.forms[id]) {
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

                            return (
    <>
      <AgencyDataGrid
        {...props}
        createAction={createAction}
        onEditRow={edit || onEditRow ? handleEditRow : undefined}
        linkComponent={Link}
      />
      {edit && editId ? (
        <FormModal
          locale={locale}
          open={Boolean(editId)}
          onClose={() => setEditId(null)}
          title={edit.title}
          description={edit.description}
          size="lg"
        >
          {edit.forms[editId]}
        </FormModal>
      ) : null}
    </>
  );
}

export const DataTable = DataGrid;
