import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import Link from "next/link";
import {
  listComplianceCases,
  listOfficerComplianceCases,
} from "@/lib/api/compliance";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  canInspectCompliance,
  canReadCompliance,
} from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ComplianceCasesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      const officerView = canInspectCompliance(user) && !canReadCompliance(user);
  if (!canReadCompliance(user) && !officerView) {
    return <ForbiddenState locale={locale} />;
  }

  const { status } = params;
  const cases = await query((token) =>
    officerView
      ? listOfficerComplianceCases(token)
      : listComplianceCases(token, status ? { status } : {}),
  );
  if (!cases.ok) {
    return <PageFailure locale={locale} error={cases.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={officerView ? t(locale, "compliance.officerCases") : t(locale, "compliance.cases")}
        description={t(locale, "compliance.description")}
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={{ ...LIST_GRID_FEATURES, edit: false }}
          exportFilename="egms-compliance-cases"
          viewHref="/compliance/cases/{id}"
          rowIds={cases.data.map((item) => item.id)}
          mobilePrimaryColumnId="column-3"
          columns={[
            t(locale, "common.created"),
            t(locale, "common.status"),
            t(locale, "compliance.assignOfficer"),
            t(locale, "common.title"),
          ]}
          empty={t(locale, "compliance.emptyCases")}
          rows={cases.data.map((item) => [
            formatDate(item.createdAt, locale),
            <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
            item.assignedOfficerUserId ? (
              <Link key={`${item.id}-o`} href={`/users/${item.assignedOfficerUserId}`} className="font-mono ui-link">
                {item.assignedOfficerUserId.slice(0, 8)}
              </Link>
            ) : (
              "—"
            ),
            item.title ?? item.id.slice(0, 8),
          ])}
          searchValues={cases.data.map((item) =>
            [item.title, item.status, item.assignedOfficerUserId, item.resolution, item.id]
              .filter(Boolean)
              .join(" "),
          )}
        />
      </PageListShell>
    </>
  );
}
