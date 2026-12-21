import { OverviewPage } from "@/features/overview/OverviewPage";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    organizationId?: string;
    stampsDomain?: string;
    stampsStatus?: string;
  }>;
}) {
  return <OverviewPage searchParams={searchParams} />;
}
