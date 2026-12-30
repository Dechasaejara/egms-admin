import type { OrganizationType } from "@/lib/api/types";
import { createOrganizationAction } from "@/features/organizations/actions";
import type { GeoNode } from "@/lib/api/types";
import { GeoCascade } from "@/components/forms/GeoCascade";
import { BilingualField } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
  modalFormShellClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { titleCase } from "@/lib/format";
import { RequiredFieldsHint } from "@/components/ui/RequiredFieldsHint";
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
      className={modal ? undefined : modalFormShellClass(false, true)}
      validateKey="organization"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <RequiredFieldsHint locale={locale} message={t(locale, "orgs.requiredHint")} />
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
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
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField label={t(locale, "common.tin")} name="tin" required />
        </FormGridItem>
        <FormGridRow>
          <BilingualField
            locale={locale}
            enName="legalNameEn"
            amName="legalNameAm"
            kind="legal"
            required
          />
        </FormGridRow>
        <FormGridRow>
          <GeoCascade regions={regions} locale={locale} required={false} />
        </FormGridRow>
        {modal ? (
          <SubmitButton locale={locale}>{t(locale, "orgs.create")}</SubmitButton>
        ) : (
          <FormGridRow className="flex justify-end">
            <SubmitButton locale={locale} className="sm:w-auto">
              {t(locale, "orgs.create")}
            </SubmitButton>
          </FormGridRow>
        )}
      </FormGrid>
    </MutationForm>
  );
}