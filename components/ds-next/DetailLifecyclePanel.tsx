import { Children, type ReactNode } from "react";
import { NavIcon } from "@/components/layout/NavIcon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDateTime } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export type DetailLifecycleStep = {
  id: string;
  label: string;
  at?: string | null;
};

function visibleChildren(children: ReactNode) {
  return Children.toArray(children).filter((child) => {
    if (child === null || child === undefined) return false;
    if (typeof child === "boolean") return false;
    return true;
  });
}

export function DetailLifecyclePanel({
  locale,
  title,
  description,
  steps,
  status,
  statusMessage,
  children,
}: {
  locale: Locale;
  title: string;
  description?: string;
  steps?: DetailLifecycleStep[];
  status?: string | null;
  statusMessage?: ReactNode;
  children?: ReactNode;
}) {
  const actions = visibleChildren(children);
  const timeline = (steps ?? []).filter((step) => Boolean(step.at));

  return (
    <aside className="ds-detail-lifecycle">
      <span className="ds-detail-lifecycle-gold-tab" aria-hidden />
      <div className="ds-detail-lifecycle-head">
        <span className="ds-detail-lifecycle-icon" aria-hidden>
          <NavIcon name="refresh" />
        </span>
        <div className="min-w-0">
          <h2 className="ds-detail-lifecycle-title">{title}</h2>
          {description ? (
            <p className="ds-detail-lifecycle-desc">{description}</p>
          ) : null}
        </div>
      </div>

      {timeline.length > 0 ? (
        <ol className="ds-detail-lifecycle-timeline">
          {timeline.map((step, index) => (
            <li
              key={step.id}
              className="ds-detail-lifecycle-step"
              data-last={index === timeline.length - 1 ? "true" : "false"}
            >
              <span className="ds-detail-lifecycle-node" aria-hidden>
                <NavIcon name="check" />
              </span>
              <div className="ds-detail-lifecycle-step-copy">
                <p className="ds-detail-lifecycle-step-title">{step.label}</p>
                {step.at ? (
                  <p className="ds-detail-lifecycle-step-time font-mono">
                    {formatDateTime(step.at, locale)}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      ) : null}

      {status || statusMessage ? (
        <div className="ds-detail-lifecycle-status">
          <span className="ds-detail-lifecycle-status-icon" aria-hidden>
            <NavIcon name="shield" />
          </span>
          <div className="ds-detail-lifecycle-status-copy">
            {statusMessage ? (
              <p className="ds-detail-lifecycle-status-text">{statusMessage}</p>
            ) : status ? (
              <StatusBadge status={status} locale={locale} />
            ) : null}
          </div>
        </div>
      ) : null}

      {actions.length > 0 ? (
        <div className="ds-detail-lifecycle-actions">{actions}</div>
      ) : actions.length === 0 && timeline.length === 0 && !status ? (
        <p className="detail-empty">{t(locale, "common.noLifecycleActions")}</p>
      ) : null}
    </aside>
  );
}
