"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sendLineEventAction } from "@/lib/actions/operations";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function HeartbeatControls({
  locale,
  productionLineId,
  canOperate = true,
}: {
  locale: Locale;
  productionLineId: string;
  canOperate?: boolean;
}) {
  const router = useRouter();
  const [auto, setAuto] = useState(false);

  useEffect(() => {
    if (!canOperate || !auto) return;
    const timer = window.setInterval(() => {
      const body = new FormData();
      body.set("eventType", "HEARTBEAT");
      void sendLineEventAction(productionLineId, {}, body).then(() => router.refresh());
    }, 30000);
    return () => window.clearInterval(timer);
  }, [auto, canOperate, productionLineId, router]);

  if (!canOperate) return null;

  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-soft">{t(locale, "ops.heartbeatHint")}</p>
      <MutationForm
        action={sendLineEventAction.bind(null, productionLineId)}
        locale={locale}
        className="flex flex-wrap gap-2"
        onSuccess={() => router.refresh()}
      >
        <input type="hidden" name="eventType" value="HEARTBEAT" />
        <SubmitButton locale={locale}>{t(locale, "ops.heartbeat")}</SubmitButton>
      </MutationForm>
      <label className="flex min-h-[var(--touch)] items-center gap-3">
        <input type="checkbox" checked={auto} onChange={(event) => setAuto(event.target.checked)} />
        <span>{t(locale, "ops.heartbeat")}</span>
      </label>
      <MutationForm
        action={sendLineEventAction.bind(null, productionLineId)}
        locale={locale}
        className="grid gap-3"
        onSuccess={() => router.refresh()}
      >
        <input type="hidden" name="eventType" value="FAULT" />
        <Field label={t(locale, "ops.faultMessage")}>
          <input className="field" name="faultMessage" required />
        </Field>
        <SubmitButton locale={locale} variant="danger">{t(locale, "ops.reportFault")}</SubmitButton>
      </MutationForm>
      <MutationForm
        action={sendLineEventAction.bind(null, productionLineId)}
        locale={locale}
        onSuccess={() => router.refresh()}
      >
        <input type="hidden" name="eventType" value="FAULT_CLEARED" />
        <SubmitButton locale={locale} variant="ghost">{t(locale, "ops.clearFault")}</SubmitButton>
      </MutationForm>
    </div>
  );
}
