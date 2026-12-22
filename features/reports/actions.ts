"use server";

import { canCreateReports } from "@/lib/auth/permissions";
import { runRedirect, type ActionState } from "@/lib/actions/state";
import { runReport } from "@/features/reports/api";
import { requireAll, textField } from "@/lib/validation/form-data";

export async function runReportAction(
  code: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [{ name: "format", errorKey: "reports.formatRequired" }]);
  if (required) return required;

  const format = textField(formData, "format") as "json" | "csv";
  const from = textField(formData, "from");
  const to = textField(formData, "to");
  const organizationId = textField(formData, "organizationId");

  const parameters: Record<string, string> = {};
  if (from) parameters.from = from;
  if (to) parameters.to = to;
  if (organizationId) parameters.organizationId = organizationId;

  return runRedirect(async (token) => {
    const result = await runReport(token, code, { format, parameters });
    return `/reports/jobs/${encodeURIComponent(result.jobId)}`;
  }, canCreateReports);
}
