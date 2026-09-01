import Link from "next/link";
import type { UidPolicy } from "@/lib/api/types";
import { BilingualName } from "@/components/ui/Bilingual";
import { PageSection, PageStat, PageStatGrid } from "@/components/ui/PageSection";
import { t, type Locale } from "@/lib/i18n";

function PolicyLink({
  locale,
  policy,
}: {
  locale: Locale;
  policy?: UidPolicy;
}) {
  if (!policy) return "—";
  return (
    <Link href={`/uid-policies/${policy.id}`} className="uid-policy-link">
      <BilingualName en={policy.nameEn} am={policy.nameAm} locale={locale} />
      <span className="font-mono text-xs text-ink-soft">{policy.code}</span>
    </Link>
  );
}

export function UidPolicyOverview({
  locale,
  live,
  draft,
  pending,
  approvedPending,
}: {
  locale: Locale;
  live?: UidPolicy;
  draft?: UidPolicy;
  pending?: UidPolicy;
  approvedPending?: UidPolicy;
}) {
  return (
    <PageSection title={t(locale, "uid.overviewTitle")}>
      <p className="text-sm text-ink-soft">{t(locale, "uid.listIntro")}</p>
      <PageStatGrid>
        <PageStat
          label={t(locale, "uid.liveTitle")}
          value={<PolicyLink locale={locale} policy={live} />}
        />
        <PageStat
          label={t(locale, "uid.draftTitle")}
          value={<PolicyLink locale={locale} policy={draft} />}
        />
        <PageStat
          label={t(locale, "uid.pendingTitle")}
          value={<PolicyLink locale={locale} policy={pending} />}
        />
        <PageStat
          label={t(locale, "uid.approvedPendingTitle")}
          value={<PolicyLink locale={locale} policy={approvedPending} />}
        />
      </PageStatGrid>
    </PageSection>
  );
}
