import { UidGeneratePanel } from "@/components/uid/UidGeneratePanel";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canCreateUid } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { listAllIssuableStampBatches } from "@/lib/platform-lists";
import { query } from "@/lib/query";

export default async function UidBatchesPage() {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canCreateUid(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const batches = await query((token) => listAllIssuableStampBatches(token));
  if (!batches.ok) {
    return <PageFailure locale={locale} error={batches.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "uid.batchesTitle")}
        description={t(locale, "uid.batchesBody")}
      />
      <UidGeneratePanel locale={locale} canGenerate />
    </>
  );
}
