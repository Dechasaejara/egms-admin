import { notFound } from "next/navigation";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { OrganizationMemberDetailView } from "@/features/organizations/components/OrganizationMemberDetailView";
import { loadOrganizationMemberDetailModel } from "@/features/organizations/load-organization-member-detail";
import type { AuthUser } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n";

export async function OrganizationMemberDetailPage({
  locale,
  actor,
  organizationId,
  memberId,
}: {
  locale: Locale;
  actor: AuthUser;
  organizationId: string;
  memberId: string;
}) {
  const model = await loadOrganizationMemberDetailModel(
    organizationId,
    memberId,
    actor,
  );
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }
  if (!model.data) notFound();

  return (
    <OrganizationMemberDetailView
      locale={locale}
      organizationId={organizationId}
      memberId={memberId}
      model={model.data}
    />
  );
}
