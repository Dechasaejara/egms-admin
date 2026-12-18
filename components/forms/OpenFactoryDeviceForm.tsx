"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field } from "@/components/ui/Bilingual";
import { Button } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";

export function OpenFactoryDeviceForm({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [deviceId, setDeviceId] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = deviceId.trim();
    if (!id) return;
    router.push(`/devices/${encodeURIComponent(id)}`);
  }

  return (
    <form onSubmit={onSubmit} className="page-panel page-form-grid max-w-xl">
      <Field label={t(locale, "ops.factoryDeviceId")}>
        <input
          className="field font-mono"
          name="deviceId"
          value={deviceId}
          onChange={(event) => setDeviceId(event.target.value)}
          required
          autoComplete="off"
          placeholder="00000000-0000-0000-0000-000000000000"
        />
      </Field>
      <button type="submit" className="btn btn-secondary w-full sm:ml-auto sm:w-auto">
        {t(locale, "ops.openRegisteredDevice")}
      </button>
    </form>
  );
}
