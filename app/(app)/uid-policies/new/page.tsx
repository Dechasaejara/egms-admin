import { listOrganizations } from "@/lib/api/organizations";
import { listProducts } from "@/lib/api/products";
import { getMarkingTypes } from "@/lib/api/reference";
import { UidPolicyForm } from "@/components/forms/UidPolicyForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { canCreateUid } from "@/lib/auth/permissions";
import { requireSession, resolveOrganization } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";
import { defaultUidPolicyValues } from "@/lib/uid-policy";

export default async function NewUidPolicyPage() {
  const { user } = await requireSession();
  const locale = await getLocale();
  const { organization } = await resolveOrganization();
  const [orgs, products, markingTypes] = await Promise.all([
    query((token) => listOrganizations(token)),
    organization
      ? query((token) => listProducts(token, organization.id))
      : Promise.resolve({ ok: true as const, data: [] }),
    query((token) => getMarkingTypes(token)),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={t(locale, "uid.createTitle")}
        description={t(locale, "uid.createBody")}
      />
      {canCreateUid(user) ? (
        <UidPolicyForm
          locale={locale}
          values={defaultUidPolicyValues(organization)}
          organizations={orgs}
          products={products}
          markingTypes={markingTypes}
        />
      ) : (
        <p className="text-sm text-ink-soft">{t(locale, "error.notFoundBody")}</p>
      )}
    </div>
  );
}
