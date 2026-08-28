import {
  assignCaseAction,
  closeCaseAction,
  resolveCaseAction,
} from "@/lib/actions/compliance";
import { listComplianceCases, listOfficerCases } from "@/lib/api/compliance";
import { Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { FilterForm, MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function ComplianceCasesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireSession();
  const locale = await getLocale();
  const { status } = await searchParams;
  const [cases, mine] = await Promise.all([
    query((token) => listComplianceCases(token, status)),
    query((token) => listOfficerCases(token, status)),
  ]);
  if (!cases.ok) {
    return <PageFailure locale={locale} error={cases.error} />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={t(locale, "compliance.cases")}
        description={t(locale, "compliance.description")}
      />
      <FilterForm locale={locale} submitLabel={t(locale, "common.filter")}>
        <Field label={t(locale, "common.status")}>
          <select className="field max-w-xs" name="status" defaultValue={status ?? ""}>
            <option value="">{t(locale, "common.all")}</option>
            {["OPEN", "ASSIGNED", "RESOLVED", "CLOSED"].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>
      </FilterForm>
      <DataGrid
        locale={locale}
        features={{ filters: true, selection: true }}
        rowIds={cases.data.map((item) => item.id)}
        columns={[t(locale, "common.number"), t(locale, "common.status"), t(locale, "common.action")]}
        empty={t(locale, "compliance.emptyCases")}
        rows={cases.data.map((item) => [
          <span key={item.id} className="font-mono">{item.id.slice(0, 8)}</span>,
          <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
          <div key={`${item.id}-a`} className="grid gap-2">
            <MutationForm locale={locale} action={assignCaseAction.bind(null, item.id)} className="grid gap-2">
              <Field label={t(locale, "compliance.assignOfficer")}>
                <input className="field" name="officerUserId" required />
              </Field>
              <SubmitButton locale={locale} className="btn btn-ghost">
                {t(locale, "common.assign")}
              </SubmitButton>
            </MutationForm>
            <MutationForm locale={locale} action={resolveCaseAction.bind(null, item.id)} className="grid gap-2">
              <Field label={t(locale, "compliance.resolution")}>
                <input className="field" name="resolution" required />
              </Field>
              <SubmitButton locale={locale} className="btn btn-ghost">
                {t(locale, "actions.approve")}
              </SubmitButton>
            </MutationForm>
            <MutationForm locale={locale} action={closeCaseAction.bind(null, item.id)} className="grid gap-2">
              <Field label={t(locale, "compliance.closeReason")}>
                <input className="field" name="reason" />
              </Field>
              <SubmitButton locale={locale} className="btn btn-danger">
                {t(locale, "actions.close")}
              </SubmitButton>
            </MutationForm>
          </div>,
        ])}
      />
      <section>
        <h2 className="mb-3 font-semibold">{t(locale, "compliance.officerCases")}</h2>
        {mine.ok ? (
          <DataGrid
            locale={locale}
            features={{ filters: true }}
            rowIds={mine.data.map((item) => item.id)}
            columns={[t(locale, "common.number"), t(locale, "common.status")]}
            empty={t(locale, "compliance.emptyCases")}
            rows={mine.data.map((item) => [
              <span key={item.id} className="font-mono">{item.id.slice(0, 8)}</span>,
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
            ])}
          />
        ) : (
          <SectionFailure locale={locale} error={mine.error} />
        )}
      </section>
    </div>
  );
}
