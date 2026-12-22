import { listUidPolicies } from "@/lib/api/uid";
import { UidBatchCard } from "@/features/stamps/components/UidBatchGenerateForm";
import { Surface } from "@/components/ui/Card";
import { PageSection } from "@dechasaejara/react";
import { SectionFailure } from "@/components/ui/QueryState";
import { listAllIssuableStampBatches } from "@/lib/platform-lists";
import { query } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export async function UidGeneratePanel({
  locale,
  defaultPolicyId,
  embedded = false,
  canGenerate,
}: {
  locale: Locale;
  defaultPolicyId?: string;
  embedded?: boolean;
  canGenerate: boolean;
}) {
  const [batches, policies] = await Promise.all([
    query((token) => listAllIssuableStampBatches(token)),
    query((token) => listUidPolicies(token, { status: "ACTIVE" })),
  ]);

  if (!batches.ok) {
    return <SectionFailure locale={locale} error={batches.error} />;
  }

  const activePolicies = policies.ok ? policies.data : [];
  const body = (
    <>
      <div>
        {!embedded ? (
          <h2 className="ui-section-title">{t(locale, "uid.generateTitle")}</h2>
        ) : null}
        <p className={`ui-section-desc ${embedded ? "" : "mt-1"}`}>
          {t(locale, "stamps.generateHint")}
        </p>
      </div>
      {!policies.ok ? <SectionFailure locale={locale} error={policies.error} /> : null}
      {batches.data.length === 0 ? (
        <p className="text-sm text-ink-soft">{t(locale, "uid.generateEmpty")}</p>
      ) : (
        <ul className="space-y-4">
          {batches.data.map((batch) => (
            <UidBatchCard
              key={batch.id}
              locale={locale}
              batch={batch}
              policies={activePolicies}
              defaultPolicyId={defaultPolicyId}
              canGenerate={canGenerate}
            />
          ))}
        </ul>
      )}
    </>
  );

  if (embedded) {
    return <section className="uid-generate-panel space-y-4">{body}</section>;
  }

  return <Surface className="space-y-4">{body}</Surface>;
}

export async function UidGenerateSection({
  locale,
  defaultPolicyId,
  canGenerate,
}: {
  locale: Locale;
  defaultPolicyId?: string;
  canGenerate: boolean;
}) {
  return (
    <PageSection title={t(locale, "uid.generateTitle")}>
      <UidGeneratePanel
        locale={locale}
        defaultPolicyId={defaultPolicyId}
        embedded
        canGenerate={canGenerate}
      />
    </PageSection>
  );
}
