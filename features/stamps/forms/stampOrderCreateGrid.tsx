import { CreateStampOrderForm } from "@/features/stamps/forms/CreateStampOrderForm";
import type { DataGridCreate } from "@/components/ui/DataGrid";
import { canOrderStamps } from "@/lib/auth/permissions";
import type { AuthUser, Facility, Organization, Product, ReferenceItem } from "@/lib/api/types";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function stampOrderCreateGrid({
  locale,
  user,
  organizations,
  facilities,
  products,
  markingTypes,
  ports,
  organizationId,
}: {
  locale: Locale;
  user: AuthUser;
  organizations: QueryResult<Organization[]>;
  facilities: Facility[];
  products: Product[];
  markingTypes: QueryResult<ReferenceItem[]>;
  ports: ReferenceItem[];
  organizationId?: string;
}): DataGridCreate | undefined {
  if (!canOrderStamps(user) || !markingTypes.ok) {
    return undefined;
  }
  return {
    label: t(locale, "stamps.newOrder"),
    title: t(locale, "stamps.newOrder"),
    description: t(locale, "stamps.prerequisites"),
    form: (
      <CreateStampOrderForm
        locale={locale}
        organizations={organizations}
        facilities={facilities}
        products={products}
        markingTypes={markingTypes}
        ports={ports}
        initialOrganizationId={organizationId}
        modal
      />
    ),
  };
}
