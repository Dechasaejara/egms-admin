import "server-only";

import { redirect } from "next/navigation";
import type { AuthUser } from "@/lib/api/types";
import { canReadUid } from "@/lib/auth/permissions";
import { ForbiddenState } from "@/components/ui/QueryState";
import { stampBatchesListPath } from "@/lib/stamp-nav";
import type { Locale } from "@/lib/i18n";

export async function UidBatchesListPage({
  locale,
  actor,
}: {
  locale: Locale;
  actor: AuthUser;
  params?: Record<string, string | string[] | undefined>;
}) {
  if (!canReadUid(actor)) return <ForbiddenState locale={locale} />;
  redirect(stampBatchesListPath());
}
