import { ComplianceRuleDetailPage } from "@/features/compliance-rules/ComplianceRuleDetailPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ComplianceRuleDetailRoutePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const [{ code: rawCode }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  return (
    <ComplianceRuleDetailPage
      locale={locale}
      actor={session.user}
      code={decodeURIComponent(rawCode)}
    />
  );
}
