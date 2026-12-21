import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { FacilityDetailView } from "@/features/facilities/components/FacilityDetailView";
import { loadFacilityDetailModel } from "@/features/facilities/load-facility-detail";
import type { AuthUser } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n";

export async function FacilityDetailPage({
  locale,
  actor,
  facilityId,
}: {
  locale: Locale;
  actor: AuthUser;
  facilityId: string;
}) {
  const model = await loadFacilityDetailModel(facilityId, actor);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }
  return (
    <FacilityDetailView
      locale={locale}
      facilityId={facilityId}
      model={model.data}
    />
  );
}
