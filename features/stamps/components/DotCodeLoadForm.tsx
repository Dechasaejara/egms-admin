"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Field } from "@/components/ui/Bilingual";
import { Button } from "@/components/ui/Button";
import { dotCodePageHref } from "@/features/stamps/lib/dot-code-nav";
import { t, type Locale } from "@/lib/i18n";

export function DotCodeLoadForm({
  locale,
  stamp,
  job,
  canStamp,
  canJob,
}: {
  locale: Locale;
  stamp: string;
  job: string;
  canStamp: boolean;
  canJob: boolean;
}) {
  const router = useRouter();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const nextStamp = String(data.get("stamp") ?? "").trim();
    const nextJob = String(data.get("job") ?? "").trim();
    router.push(dotCodePageHref({ stamp: nextStamp, job: nextJob, markPage: 1 }));
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      {canStamp ? (
        <Field label={t(locale, "ops.dotCodeStamp")}>
          <input
            className="field font-mono"
            name="stamp"
            defaultValue={stamp}
            autoComplete="off"
          />
        </Field>
      ) : null}
      {canJob ? (
        <Field label={t(locale, "ops.dotCodeJob")}>
          <input className="field font-mono" name="job" defaultValue={job} autoComplete="off" />
        </Field>
      ) : null}
      <div className="sm:col-span-2">
        <Button type="submit" variant="primary" className="w-full sm:w-fit">
          {t(locale, "ops.dotCodeLoad")}
        </Button>
      </div>
    </form>
  );
}
