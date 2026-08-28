import Link from "next/link";
import { getStampByUid, listStampReturns, listStamps } from "@/lib/api/stamps";
import { listFacilities } from "@/lib/api/facilities";
import { SelectWorkingOrg } from "@/components/ui/SelectWorkingOrg";
import { requireOrganizationPage } from "@/lib/dal";
import { StampOpsPanel } from "@/components/forms/StampOpsPanel";
import { Field } from "@/components/ui/Bilingual";
import { FilterForm } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PrintButton } from "@/components/ui/PrintButton";
import { canManageStamps } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

const STATUSES = [
  "ISSUED",
  "ALLOCATED",
  "DELIVERED",
  "AFFIXED",
  "ACTIVATED",
  "IN_MARKET",
  "RETURN_REQUESTED",
  "RETURNED",
  "DESTROYED",
  "REVOKED",
];

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ uid?: string; status?: string }>;
}) {
  const locale = await getLocale();
  const { uid, status } = await searchParams;
  const scoped = await requireOrganizationPage();
  if (!scoped.ok) return <SelectWorkingOrg locale={locale} />;
  const { organization, session } = scoped;
  const stamps = await query((token) =>
    listStamps(token, organization.id, { status: status || undefined }),
  );
  const returns = await query((token) =>
    listStampReturns(token, organization.id),
  );
  if (!stamps.ok) {
    return <PageFailure locale={locale} error={stamps.error} />;
  }
  const facilities = await query((token) => listFacilities(token, organization.id));
  const lookup = uid
    ? await query((token) => getStampByUid(token, uid))
    : null;
  const issued = stamps.data.filter((stamp) => (stamp.status ?? "").toUpperCase() === "ISSUED");

  return (
    <div className="space-y-8">
      <PageHeader
        title={t(locale, "inventory.title")}
        description={t(locale, "inventory.description")}
      />
      <div className="flex flex-col gap-3 no-print sm:flex-row sm:flex-wrap">
        <FilterForm locale={locale} submitLabel={t(locale, "common.lookUp")}>
          <Field label={t(locale, "common.scanUid")}>
            <input
              className="field max-w-md font-mono"
              name="uid"
              defaultValue={uid}
            />
          </Field>
        </FilterForm>
        <FilterForm locale={locale} submitLabel={t(locale, "common.filter")}>
          <Field label={t(locale, "inventory.filterStatus")}>
            <select className="field max-w-xs" name="status" defaultValue={status ?? ""}>
              <option value="">{t(locale, "common.all")}</option>
              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
        </FilterForm>
        {issued.length ? <PrintButton locale={locale} /> : null}
      </div>
      {lookup?.ok ? (
        <div className="card p-5">
          <Link className="font-mono font-semibold text-brand" href={`/inventory/${lookup.data.id}`}>
            {lookup.data.uid ?? lookup.data.id}
          </Link>
          <div className="mt-2">
            <StatusBadge status={lookup.data.status} locale={locale} />
          </div>
        </div>
      ) : null}
      {lookup && !lookup.ok ? (
        <SectionFailure
          locale={locale}
          error={lookup.error}
          message={
            lookup.error.status === 404
              ? t(locale, "error.lookupEmpty")
              : lookup.error.message
          }
        />
      ) : null}
      <div className="print-only hidden">
        <h2 className="mb-3 font-semibold">{t(locale, "inventory.printIssued")}</h2>
        <ul className="font-mono text-sm">
          {issued.map((stamp) => (
            <li key={stamp.id}>{stamp.uid}</li>
          ))}
        </ul>
      </div>
      <StampOpsPanel
        locale={locale}
        stamps={stamps.data}
        facilities={facilities.ok ? facilities.data : []}
        showReturn
        canManage={canManageStamps(session.user)}
      />
      <section className="space-y-3">
        <h2 className="font-semibold">{t(locale, "inventory.returns")}</h2>
        {returns.ok ? (
          returns.data.length ? (
            <ul className="card">
              {returns.data.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-4 py-3 text-sm last:border-b-0">
                  <span className="font-mono">
                    {(item.stampIds ?? (item.stampId ? [item.stampId] : [])).join(", ") || item.id}
                  </span>
                  <StatusBadge status={item.status} locale={locale} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="card card-ledger px-4 py-8 text-center text-sm text-ink-soft">
              {t(locale, "inventory.empty")}
            </p>
          )
        ) : (
          <SectionFailure locale={locale} error={returns.error} />
        )}
      </section>
    </div>
  );
}
