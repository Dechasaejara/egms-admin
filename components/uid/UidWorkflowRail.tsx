import { t, type Locale } from "@/lib/i18n";
import { UID_PHASES, UID_PHASE_LABEL } from "@/lib/uid-policy";

export function UidWorkflowRail({
  locale,
  current,
}: {
  locale: Locale;
  current: number;
}) {
  return (
    <ol className="uid-phase-rail" aria-label={t(locale, "uid.railTitle")}>
      {UID_PHASES.map((phase, index) => {
        const state =
          index < current ? "done" : index === current ? "current" : "todo";
        return (
          <li key={phase} data-state={state}>
            <span className="uid-phase-rail-index" aria-hidden>
              {index + 1}
            </span>
            <span className="uid-phase-rail-label">{t(locale, UID_PHASE_LABEL[phase])}</span>
          </li>
        );
      })}
    </ol>
  );
}
