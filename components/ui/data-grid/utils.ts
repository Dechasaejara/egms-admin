import { isValidElement, type ReactNode } from "react";
import type { DataGridColumn } from "./types";

export function nodeText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join(" ");
  if (isValidElement(node)) {
    const props = node.props as {
      children?: ReactNode;
      status?: string;
      value?: string | number;
      title?: string;
    };
    return [nodeText(props.children), props.status, props.value, props.title]
      .filter(Boolean)
      .join(" ");
  }
  return "";
}

export function compareValues(left: string | number, right: string | number) {
  if (typeof left === "number" && typeof right === "number") return left - right;
  return String(left).localeCompare(String(right), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

export function escapeCsv(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

export function downloadFile(contents: string, type: string, filename: string) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function uniqueCellValues(values: Array<string | undefined>) {
  return [
    ...new Set(
      values
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ].sort((left, right) =>
    left.localeCompare(right, undefined, { numeric: true, sensitivity: "base" }),
  );
}

export function usesSelectFilter(column: DataGridColumn, options: string[]) {
  if (column.filter === "select") return true;
  if (column.filter === "text") return false;
  return (
    options.length > 0 &&
    options.length <= 12 &&
    options.every((value) => value.length <= 32)
  );
}

export function normalizeColumns(columns: Array<string | DataGridColumn>) {
  return columns.map((column, index): DataGridColumn =>
    typeof column === "string"
      ? {
          id: `column-${index}`,
          label: column,
          sortable: true,
          filterable: true,
          visible: true,
        }
      : {
          sortable: true,
          filterable: true,
          visible: true,
          ...column,
        },
  );
}

export function pageNumbers(current: number, total: number, window = 5) {
  if (total <= window + 2) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  const half = Math.floor(window / 2);
  let start = Math.max(1, current - half);
  let end = Math.min(total, start + window - 1);
  start = Math.max(1, end - window + 1);
  const pages: Array<number | "ellipsis"> = [];
  if (start > 1) {
    pages.push(1);
    if (start > 2) pages.push("ellipsis");
  }
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < total) {
    if (end < total - 1) pages.push("ellipsis");
    pages.push(total);
  }
  return pages;
}

export function resolveRowHref(template: string, id: string) {
  if (template.includes("{id}")) return template.replaceAll("{id}", id);
  return `${template.replace(/\/$/, "")}/${id}`;
}
