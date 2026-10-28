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

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function toExcelWorkbook(columns: string[], rows: string[][]) {
  const header = columns
    .map((column) => `<Cell><Data ss:Type="String">${escapeXml(column)}</Data></Cell>`)
    .join("");
  const body = rows
    .map(
      (row) =>
        `<Row>${row
          .map((cell) => `<Cell><Data ss:Type="String">${escapeXml(cell)}</Data></Cell>`)
          .join("")}</Row>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Worksheet ss:Name="Export"><Table><Row>${header}</Row>${body}</Table></Worksheet>
</Workbook>`;
}

export function openPdfExport(title: string, columns: string[], rows: string[][]) {
  const popup = window.open("", "_blank", "noopener,noreferrer,width=960,height=720");
  if (!popup) return false;
  const head = columns.map((column) => `<th>${escapeXml(column)}</th>`).join("");
  const body = rows
    .map(
      (row) =>
        `<tr>${row.map((cell) => `<td>${escapeXml(cell)}</td>`).join("")}</tr>`,
    )
    .join("");
  popup.document.open();
  popup.document.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeXml(title)}</title>
<style>
  body { margin: 1.5rem; font-family: "Segoe UI", "Noto Sans Ethiopic", sans-serif; color: rgb(18 32 24); }
  h1 { margin: 0 0 1rem; font-size: 1.125rem; font-weight: 650; }
  table { width: 100%; border-collapse: collapse; font-size: 0.8125rem; }
  th, td { border: 1px solid rgb(18 32 24 / 0.12); padding: 0.45rem 0.6rem; text-align: left; }
  th { background: rgb(13 122 74); color: white; font-weight: 650; }
  tr:nth-child(even) td { background: rgb(243 246 244); }
</style>
</head>
<body>
<h1>${escapeXml(title)}</h1>
<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
</body>
</html>`);
  popup.document.close();
  popup.focus();
  popup.print();
  return true;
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
  const end = Math.min(total, start + window - 1);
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
