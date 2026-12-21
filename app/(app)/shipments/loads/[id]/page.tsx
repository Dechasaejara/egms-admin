import { ShipmentLoadDetailPage } from "@/features/shipments/ShipmentLoadDetailPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ShipmentLoadRoutePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const [{ id }, query, { locale, session }] = await Promise.all([
    params,
    searchParams,
    loadPageBootstrap(),
  ]);
  return (
    <ShipmentLoadDetailPage
      locale={locale}
      actor={session.user}
      shipmentId={id}
      organizationId={query.organizationId}
    />
  );
}
