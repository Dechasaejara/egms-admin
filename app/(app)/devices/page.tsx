import {
  approveProfileAction,
  reclassifyPrinterAction,
  registerPrinterAction,
} from "@/lib/actions/operations";
import { listAllFacilities } from "@/lib/platform-lists";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, SectionFailure } from "@/components/ui/QueryState";
import { canApproveStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function DevicesPage() {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canApproveStamps(user)) return <ForbiddenState locale={locale} />;
  const facilities = await query((token) => listAllFacilities(token));

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.devicesTitle")}
        description={t(locale, "ops.devicesBody")}
      />
      <PageListShell>
        <div className="grid gap-6 lg:grid-cols-2">
          {facilities.ok ? (
            <MutationForm action={registerPrinterAction} locale={locale} className="card grid gap-4 p-5">
              <DropdownField
                locale={locale}
                label={t(locale, "common.facility")}
                name="facilityId"
                required
                options={facilities.data.map((facility) => ({
                  value: facility.id,
                  label: facility.nameEn,
                  searchText: `${facility.nameEn} ${facility.nameAm ?? ""}`,
                }))}
              />
              <Field label={t(locale, "ops.deviceCode")}>
                <input className="field font-mono" name="deviceCode" required />
              </Field>
              <DropdownField
                locale={locale}
                label={t(locale, "ops.printerClass")}
                name="printerClass"
                required
                options={[
                  { value: "LINE", label: "LINE" },
                  { value: "HANDHELD", label: "HANDHELD" },
                ]}
              />
              <SubmitButton locale={locale}>{t(locale, "ops.registerPrinter")}</SubmitButton>
            </MutationForm>
          ) : (
            <SectionFailure locale={locale} error={facilities.error} />
          )}
          <MutationForm action={reclassifyPrinterAction} locale={locale} className="card grid gap-4 p-5">
            <Field label={t(locale, "ops.deviceId")}>
              <input className="field font-mono" name="deviceId" required />
            </Field>
            <DropdownField
              locale={locale}
              label={t(locale, "ops.printerClass")}
              name="printerClass"
              required
              options={[
                { value: "LINE", label: "LINE" },
                { value: "HANDHELD", label: "HANDHELD" },
              ]}
            />
            <SubmitButton locale={locale} variant="ghost">{t(locale, "ops.reclassify")}</SubmitButton>
          </MutationForm>
          <MutationForm action={approveProfileAction} locale={locale} className="card grid gap-4 p-5">
            <Field label={t(locale, "ops.profileId")}>
              <input className="field font-mono" name="profileId" required />
            </Field>
            <SubmitButton locale={locale}>{t(locale, "ops.approveProfile")}</SubmitButton>
          </MutationForm>
        </div>
      </PageListShell>
    </>
  );
}
