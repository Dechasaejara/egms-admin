import type { DataGridFeatures } from "@/components/ui/data-grid/types";

export const LIST_GRID_FEATURES: DataGridFeatures = {
  filters: true,
  selection: true,
};

export const NESTED_GRID_FEATURES: DataGridFeatures = {
  filters: true,
  sorting: true,
  pagination: true,
  selection: false,
  columnVisibility: false,
  density: false,
  export: false,
  copy: false,
  print: false,
  refresh: true,
  edit: false,
};
