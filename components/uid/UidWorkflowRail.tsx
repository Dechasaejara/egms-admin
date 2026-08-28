import { t, type Locale } from "@/lib/i18n";
import { UID_WORKFLOW_STEPS } from "@/lib/uid-policy";

const STEP_LABEL: Record<(typeof UID_WORKFLOW_STEPS)[number], string> = {
  create: "uid.create",
  validate: "actions.validate",
  preview: "uid.preview",
  submit: "actions.submit",
  approve: "actions.approve",
  activate: "actions.activate",
  generate: "common.generate",
};

export function UidWorkflowRail({
  locale,
  current,
}: {
  locale: Locale;
  current: number;
}) {
  return (
    <ol className="workflow-rail" aria-label={t(locale, "uid.railTitle")}>
      {UID_WORKFLOW_STEPS.map((step, index) => {
        const state =
          index < current ? "done" : index === current ? "current" : "todo";
        return (
          <li key={step} data-state={state}>
            <span className="workflow-rail-index" aria-hidden>
              {index + 1}
            </span>
            <span>{t(locale, STEP_LABEL[step])}</span>
          </li>
        );
      })}
    </ol>
  );
}
