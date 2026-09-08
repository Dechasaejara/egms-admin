import { redirect } from "next/navigation";
import { stampOrderPath } from "@/lib/stamp-nav";

export default async function LegacyStampOrderRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(stampOrderPath(id));
}
