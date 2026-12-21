import { OrganizationMemberDetailPage } from "@/features/organizations/OrganizationMemberDetailPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

export const instant = false;

export default async function OrganizationMemberRoutePage({
  params,
}: {
  params: Promise<{ id: string; memberId: string }>;
}) {
  const [{ id, memberId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  return (
    <OrganizationMemberDetailPage
      locale={locale}
      actor={session.user}
      organizationId={id}
      memberId={memberId}
    />
  );
}
