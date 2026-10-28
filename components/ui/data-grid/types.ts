import type { ReactNode } from "react";

export type DataGridColumn = {
  id: string;
  label: string;
  sortable?: boolean;
  filterable?: boolean;
  visible?: boolean;
  align?: "left" | "center" | "right";
  className?: string;
  width?: string;
  minWidth?: string;
  filter?: "text" | "select";
  filterOptions?: string[];
};

export type DataGridFeatures = {
  search?: boolean;
  filters?: boolean;
  sorting?: boolean;
  pagination?: boolean;
  selection?: boolean;
  rowNumbers?: boolean;
  columnVisibility?: boolean;
  density?: boolean;
  export?: boolean;
  copy?: boolean;
  print?: boolean;
  refresh?: boolean;
  view?: boolean;
  edit?: boolean;
};

export type DataGridDensity = "comfortable" | "compact";

export type DataGridCreate = {
  label: string;
  title: string;
  description?: string;
  form: ReactNode;
};

export type DataGridEdit = {
  title: string;
  description?: string;
  forms: Record<string, ReactNode>;
};

export type DataGridServerPagination = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type DataGridProps = {
  columns: Array<string | DataGridColumn>;
  rows: ReactNode[][];
  empty: string;
  locale: import("@/lib/i18n").Locale;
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
};

export type SortState = {
  columnId: string;
  direction: "asc" | "desc";
} | null;

export type Panel = "filters" | "columns" | "export" | "more" | null;

export const DEFAULT_FEATURES: Required<DataGridFeatures> = {
  search: true,
  filters: false,
  sorting: true,
  pagination: true,
  selection: false,
  rowNumbers: true,
  columnVisibility: false,
  density: false,
  export: true,
  copy: false,
  print: false,
  refresh: false,
  view: true,
  edit: true,
};
