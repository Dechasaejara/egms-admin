import { upsertTemplateAction } from "@/lib/actions/admin";
import { listAdminReference, listNotificationTemplates } from "@/lib/api/admin";
import { getLanguages } from "@/lib/api/reference";
import { NOTIFICATION_CHANNELS, type AdminReferenceRow, type ReferenceItem } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

function languageLabel(item: AdminReferenceRow | ReferenceItem) {
  return item.nameEn || ("name" in item ? item.name : undefined) || item.code;
}

export default async function TemplatesPage() {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const [templates, adminLanguages] = await Promise.all([
    query((token) => listNotificationTemplates(token)),
    query((token) => listAdminReference(token, "languages")),
  ]);
  if (!templates.ok) {
    return <PageFailure locale={locale} error={templates.error} />;
  }

  const languages = adminLanguages.ok
    ? adminLanguages
    : await query((token) => getLanguages(token));

  return (
    <div className="space-y-8">
      <PageHeader
        title={t(locale, "admin.templatesTitle")}
        description={t(locale, "admin.templatesBody")}
      />
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        rowIds={templates.data.map((item) => item.id ?? `${item.code}-${item.languageId}`)}
        columns={[
          t(locale, "common.code"),
          t(locale, "common.name"),
          t(locale, "admin.channel"),
          t(locale, "admin.languageId"),
          t(locale, "common.status"),
        ]}
        empty={t(locale, "admin.emptyTemplates")}
        rows={templates.data.map((item) => [
          <span key={`${item.code}-c`} className="font-mono">
            {item.code}
          </span>,
          item.name,
          item.channel,
          item.languageId,
          <StatusBadge key={`${item.code}-s`} status={item.status} locale={locale} />,
        ])}
      />
      <MutationForm
        action={upsertTemplateAction}
        locale={locale}
        className="card grid gap-4 p-5 sm:grid-cols-2"
      >
        <Field label={t(locale, "common.code")}>
          <input className="field font-mono" name="code" required />
        </Field>
        <Field label={t(locale, "common.name")}>
          <input className="field" name="name" required />
        </Field>
        <Field label={t(locale, "admin.channel")}>
          <select className="field" name="channel" required>
            {NOTIFICATION_CHANNELS.map((channel) => (
              <option key={channel} value={channel}>
                {channel}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t(locale, "admin.languageId")}>
          <select className="field" name="languageId" required>
            {languages.ok
              ? languages.data.map((item) => (
                  <option key={item.id} value={item.id}>
                    {languageLabel(item)}
                  </option>
                ))
              : null}
          </select>
        </Field>
        {!languages.ok ? (
          <div className="sm:col-span-2">
            <SectionFailure locale={locale} error={languages.error} />
          </div>
        ) : null}
        <Field label={t(locale, "admin.subject")}>
          <input className="field" name="subject" />
        </Field>
        <Field label={t(locale, "common.status")}>
          <select className="field" name="status" defaultValue="ACTIVE">
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label={t(locale, "admin.body")}>
            <textarea className="field" name="body" rows={6} required />
          </Field>
        </div>
        <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
      </MutationForm>
    </div>
  );
}
