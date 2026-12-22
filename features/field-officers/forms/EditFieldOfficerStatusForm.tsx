import type { AuthUser } from "@/lib/api/types";
import { patchFieldOfficerStatusAction } from "@/features/field-officers/actions";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import { titleCase } from "@/lib/format";

function nextStatuses(current: string | undefined): string[] {
  switch ((current ?? "").toUpperCase()) {
    case "ACTIVE":
      return ["ON_LEAVE", "SUSPENDED", "DEACTIVATED"];
    case "ON_LEAVE":
      return ["ACTIVE", "SUSPENDED", "DEACTIVATED"];
    case "SUSPENDED":
      return ["ACTIVE", "ON_LEAVE", "DEACTIVATED"];
    default:
      return [];
  }
}

export function EditFieldOfficerStatusForm({
  locale,
  officer,
  modal = false,
}: {
  locale: Locale;
  officer: AuthUser;
  modal?: boolean;
}) {
  const options = nextStatuses(officer.status);
  const current = (officer.status ?? "").toUpperCase();

  if (current === "DEACTIVATED") {
    return (
      <p className="text-sm text-muted">{t(locale, "fieldOfficers.deactivatedHint")}</p>
    );
  }

  if (current === "LOCKED") {
    return (
      <p className="text-sm text-muted">{t(locale, "fieldOfficers.lockedHint")}</p>
    );
  }

  if (options.length === 0) {
    return (
      <p className="text-sm text-muted">{t(locale, "fieldOfficers.noStatusActions")}</p>
    );
  }

  return (
    <MutationForm
      action={patchFieldOfficerStatusAction.bind(null, officer.id)}
      locale={locale}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridRow>
          <p className="text-sm text-muted">
            {t(locale, "common.status")}:{" "}
            {statusLabel(locale, officer.status) || titleCase(officer.status ?? "")}
          </p>
        </FormGridRow>
        <FormGridRow>
          <DropdownField
            label={t(locale, "fieldOfficers.newStatus")}
            locale={locale}
            name="status"
            required
            defaultValue={options[0]}
            options={options.map((status) => ({
              value: status,
              label: statusLabel(locale, status),
            }))}
          />
        </FormGridRow>
        <FormGridRow>
          <Field
            label={t(locale, "fieldOfficers.reason")}
            hint={t(locale, "fieldOfficers.reasonHint")}
          >
            <textarea
              className="field"
              name="reason"
              rows={3}
              autoComplete="off"
            />
          </Field>
        </FormGridRow>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
            {t(locale, "fieldOfficers.updateStatus")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
