import { Button } from "@/components/ui/Button";
import { DateField } from "@dechasaejara/react";
import { TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";
import type { AuditDateRange } from "@/features/audit/audit-query";

export function AuditRangeToolbar({
  locale,
  range,
  organizationScopeParam,
  resourceType,
  action,
  actorUserId,
}: {
  locale: Locale;
  range: AuditDateRange;
  organizationScopeParam?: string;
  resourceType?: string;
  action?: string;
  actorUserId?: string;
}) {
  return (
    <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
      <input type="hidden" name="page" value="1" />
      {organizationScopeParam ? (
        <input type="hidden" name="organizationId" value={organizationScopeParam} />
      ) : null}
      <label className="grid gap-1 text-sm">
        <span>{t(locale, "ops.auditFrom")}</span>
        <DateField locale={locale} name="from" defaultValue={range.from} required />
      </label>
      <label className="grid gap-1 text-sm">
        <span>{t(locale, "ops.auditTo")}</span>
        <DateField locale={locale} name="to" defaultValue={range.to} required />
      </label>
      <TextField
        name="resourceType"
        label={t(locale, "common.resourceType")}
        defaultValue={resourceType ?? ""}
        maxLength={120}
      />
      <TextField
        name="action"
        label={t(locale, "common.action")}
        defaultValue={action ?? ""}
        maxLength={120}
      />
      <TextField
        name="actorUserId"
        label={t(locale, "common.actor")}
        defaultValue={actorUserId ?? ""}
        maxLength={120}
      />
      <Button type="submit" variant="primary">
        {t(locale, "audit.applyRange")}
      </Button>
    </form>
  );
}
