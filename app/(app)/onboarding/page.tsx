import { OnboardingPage } from "@/features/onboarding/OnboardingPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function OnboardingRoutePage() {
  const { locale, session } = await loadPageBootstrap();
  return <OnboardingPage locale={locale} actor={session.user} />;
}
