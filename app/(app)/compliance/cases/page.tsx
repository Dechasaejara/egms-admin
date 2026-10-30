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
  isFieldOfficer,
} from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function ComplianceCasesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  const officerView = isFieldOfficer(user) && canInspectCompliance(user) && !canReadCompliance(user);
  if (!canReadCompliance(user) && !officerView) {
    return <ForbiddenState locale={locale} />;
  }

  const { status } = await searchParams;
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
