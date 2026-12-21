import { FacilityCreatePage } from "@/features/facilities/FacilityCreatePage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function NewFacilityRoutePage() {
  const { locale, session } = await loadPageBootstrap();
  return <FacilityCreatePage locale={locale} actor={session.user} />;
}
