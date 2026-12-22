import "server-only";

import type { AuthUser } from "@/lib/api/types";
import { listOrganizationsForScopePicker } from "@/features/designer/api";
import { parseDesignerUrlQuery } from "@/features/designer/schemas";
import { CapDesignerStudio } from "@/features/designer/components/CapDesignerStudio";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canReadStamps } from "@/lib/auth/permissions";
import type { Locale } from "@/lib/i18n";
import { query } from "@/lib/query";

export async function DesignerPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  if (!canReadStamps(actor)) return <ForbiddenState locale={locale} />;

  const urlQuery = parseDesignerUrlQuery(params);
  const organizations = await query((token) =>
    listOrganizationsForScopePicker(token),
  );
  if (!organizations.ok) {
    return <PageFailure locale={locale} error={organizations.error} />;
  }

  return (
    <PageListShell>
      <CapDesignerStudio
        locale={locale}
        organizations={organizations.data}
        initialParams={urlQuery}
      />
    </PageListShell>
  );
}
