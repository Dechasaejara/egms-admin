import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { OrganizationDetailView } from "@/features/organizations/components/OrganizationDetailView";
import { loadOrganizationDetailModel } from "@/features/organizations/load-organization-detail";
import type { AuthUser } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n";

export async function OrganizationDetailPage({
  locale,
  actor,
  organizationId,
}: {
  locale: Locale;
  actor: AuthUser;
  organizationId: string;
}) {
  const model = await loadOrganizationDetailModel(organizationId, actor);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }
  return (
    <OrganizationDetailView
      locale={locale}
      actor={actor}
      organizationId={organizationId}
      model={model.data}
    />
  );
}
