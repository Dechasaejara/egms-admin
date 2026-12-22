import { updateOrganizationAction } from "@/features/organizations/actions";
import type { Organization } from "@/lib/api/types";
import { BilingualField } from "@/components/ui/Bilingual";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function EditOrganizationForm({
  locale,
  organization,
  modal = false,
}: {
  locale: Locale;
  organization: Organization;
  modal?: boolean;
}) {
  return (
    <MutationForm action={updateOrganizationAction.bind(null, organization.id)} locale={locale}>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.organizationType")}
            value={titleCase(organization.organizationType)}
            readOnly
            disabled
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.tin")}
            value={organization.tin}
            readOnly
            disabled
            className="font-mono"
          />
        </FormGridItem>
        <FormGridRow>
          <BilingualField
            locale={locale}
            enName="legalNameEn"
            amName="legalNameAm"
            kind="legal"
            enDefault={organization.legalNameEn}
            amDefault={organization.legalNameAm}
            required
          />
        </FormGridRow>
        <FormGridRow>
          <BilingualField
            locale={locale}
            enName="tradeNameEn"
            amName="tradeNameAm"
            kind="brand"
            enDefault={organization.tradeNameEn}
            amDefault={organization.tradeNameAm}
          />
        </FormGridRow>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "orgs.registrationNumber")}
            value={organization.registrationNumber ?? ""}
            readOnly
            disabled
            className="font-mono"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "orgs.website")}
            name="website"
            type="url"
            defaultValue={organization.website ?? ""}
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.email")}
            name="contactEmail"
            type="email"
            defaultValue={organization.contactEmail ?? ""}
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "orgs.contactPhone")}
            name="contactPhone"
            defaultValue={organization.contactPhone ?? ""}
          />
        </FormGridItem>
        {modal ? (
          <SubmitButton locale={locale}>{t(locale, "common.update")}</SubmitButton>
        ) : (
          <FormGridRow className="flex justify-end">
            <SubmitButton locale={locale} className="sm:w-fit">
              {t(locale, "common.update")}
            </SubmitButton>
          </FormGridRow>
        )}
      </FormGrid>
    </MutationForm>
  );
}