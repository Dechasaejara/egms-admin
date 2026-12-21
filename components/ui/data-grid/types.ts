import type { ReactNode } from "react";

export type {
  DataGridColumn,
  DataGridFeatures,
  DataGridQuery,
  DataGridServerPagination,
  DataGridSort,
} from "@dechasaejara/react";

/** EGMS create-modal payload — mapped to DS `createAction`. */
export type DataGridCreate = {
  label: string;
  title: string;
  description?: string;
  form: ReactNode;
};

/**
 * EGMS row edit — prefer `renderForm(id)` (one form when opened).
 * `forms` map kept for legacy lists; avoid prebuilding every row.
 */
export type DataGridEdit = {
  title: string;
  description?: string;
  forms?: Record<string, ReactNode>;
  renderForm?: (id: string) => ReactNode;
};
