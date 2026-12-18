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

/** EGMS per-row edit forms — mapped to DS `onEditRow` + FormModal. */
export type DataGridEdit = {
  title: string;
  description?: string;
  forms: Record<string, ReactNode>;
};
