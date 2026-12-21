import { createProductionLineAction } from "@/lib/actions/production-lines";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextArea, TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";

export function CreateProductionLineForm({
  locale,
  facilityId,
  modal = true,
  disabled = false,
}: {
  locale: Locale;
  facilityId: string;
  modal?: boolean;
  disabled?: boolean;
}) {
  return (
    <MutationForm action={createProductionLineAction.bind(null, facilityId)} locale={locale}>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "productionLines.lineCode")}
            name="lineCode"
            pattern="[A-Za-z0-9_-]+"
            required
            disabled={disabled}
            className="font-mono"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.name")}
            name="name"
            required
            disabled={disabled}
          />
        </FormGridItem>
        <FormGridRow>
          <TextArea
            label={t(locale, "common.description")}
            name="description"
            disabled={disabled}
            rows={3}
          />
        </FormGridRow>
        {disabled ? (
          <FormGridRow>
            <p className="text-sm text-ink-soft">
              {t(locale, "productionLines.facilityNotActive")}
            </p>
          </FormGridRow>
        ) : (
          <FormGridRow className={modal ? "flex justify-end" : undefined}>
            <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
              {t(locale, "productionLines.add")}
            </SubmitButton>
          </FormGridRow>
        )}
      </FormGrid>
    </MutationForm>
  );
}
