import { UidPolicyComponentPage } from "@/features/uid-policies/UidPolicyComponentPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function UidPolicyComponentRoutePage({
  params,
}: {
  params: Promise<{ id: string; position: string }>;
}) {
  const [{ id, position }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  return (
    <UidPolicyComponentPage
      locale={locale}
      actor={session.user}
      policyId={id}
      position={position}
    />
  );
}
