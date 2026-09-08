import { redirect } from "next/navigation";
import { stampOrderPath } from "@/lib/stamp-nav";

export default async function LegacyStampLineRedirectPage({
  params,
}: {
  params: Promise<{ id: string; itemId: string }>;
}) {
  const { id } = await params;
  redirect(stampOrderPath(id));
}
