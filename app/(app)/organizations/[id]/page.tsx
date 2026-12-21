import { OrganizationDetailPage } from "@/features/organizations/OrganizationDetailPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

export const instant = false;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { locale, session }] = await Promise.all([params, loadPageBootstrap()]);
  return <OrganizationDetailPage locale={locale} actor={session.user} organizationId={id} />;
}
