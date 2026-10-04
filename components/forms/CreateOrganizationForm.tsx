import type { OrganizationType } from "@/lib/api/types";
import { createOrganizationAction } from "@/lib/actions/organizations";
import type { GeoNode } from "@/lib/api/types";
import { GeoCascade } from "@/components/forms/GeoCascade";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

const DEFAULT_ORGANIZATION_TYPES: OrganizationType[] = ["MANUFACTURER", "IMPORTER"];

export function CreateOrganizationForm({
  locale,
  regions,
  organizationTypes = DEFAULT_ORGANIZATION_TYPES,
  modal = false,
}: {
  locale: Locale;
  regions: GeoNode[];
  organizationTypes?: OrganizationType[];
  modal?: boolean;
}) {
  const types = organizationTypes.length ? organizationTypes : DEFAULT_ORGANIZATION_TYPES;

  return (
    <MutationForm
      action={createOrganizationAction}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-panel space-y-5"}
      validateKey="organization"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <DropdownField
        label={t(locale, "common.organizationType")}
        locale={locale}
        name="organizationType"
        required
        defaultValue={types[0]}
        options={types.map((type) => ({
          value: type,
          label: titleCase(type),
        }))}
      />
      <Field label={t(locale, "common.tin")}>
        <input className="field" name="tin" required />
      </Field>
      <div className={modal ? "sm:col-span-2" : undefined}>
        <BilingualField
          locale={locale}
          enName="legalNameEn"
          amName="legalNameAm"
          kind="legal"
          required
        />
      </div>
      <div className={modal ? "sm:col-span-2" : undefined}>
        <GeoCascade regions={regions} locale={locale} />
      </div>
      <SubmitButton
        locale={locale}
        className={modal ? "col-span-full w-full sm:ml-auto sm:w-auto" : undefined}
      >
        {t(locale, "orgs.create")}
      </SubmitButton>
    </MutationForm>
  );
}
