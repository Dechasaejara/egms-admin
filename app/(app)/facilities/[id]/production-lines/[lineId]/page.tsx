import { FacilityProductionLinePage } from "@/features/facilities/FacilityProductionLinePage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ProductionLineDetailRoutePage({
  params,
}: {
  params: Promise<{ id: string; lineId: string }>;
}) {
  const [{ id, lineId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  return (
    <FacilityProductionLinePage
      locale={locale}
      actor={session.user}
      facilityId={id}
      lineId={lineId}
    />
  );
}
