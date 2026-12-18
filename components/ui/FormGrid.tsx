import type { ReactNode } from "react";
import {
  FieldGroup as AgencyFieldGroup,
  FormGrid as AgencyFormGrid,
  FormGridItem as AgencyFormGridItem,
} from "@dechasaejara/react";

export { AgencyFieldGroup as FieldGroup };
export { AgencyFormGrid as FormGrid };
export { AgencyFormGridItem as FormGridItem };

/** Mehbub 12-column grid + legacy two-column `page-form-grid` spacing. */
export const PAGE_FORM_GRID_CLASS = "page-form-grid agency-form-grid";

/** Full-width field row (replaces `page-form-grid-span-2`). */
export function FormGridRow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <AgencyFormGridItem span={12} className={className}>{children}</AgencyFormGridItem>;
}

/** Dialog / modal forms — same 12-col Mehbub grid with tighter gap. */
export const MODAL_FORM_GRID_CLASS = "agency-form-grid gap-4";

export function modalFormShellClass(modal: boolean | undefined, panel = false) {
  if (modal) return undefined;
  return panel ? "page-panel" : undefined;
}

export function formGridClass(modal: boolean | undefined) {
  return modal ? MODAL_FORM_GRID_CLASS : PAGE_FORM_GRID_CLASS;
}

/** Full-width cell inside `.agency-form-grid` (legacy `page-form-grid-span-2` / `sm:col-span-2`). */
export const FORM_GRID_FULL_CLASS = "agency-form-grid-full";