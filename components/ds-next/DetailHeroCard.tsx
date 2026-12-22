import type { ReactNode } from "react";
import { NavIcon } from "@/components/layout/NavIcon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { Locale } from "@/lib/i18n";

export type DetailHeroMetaItem = {
  id: string;
  label: string;
  value: ReactNode;
  icon?: string;
  mono?: boolean;
};

export function DetailHeroCard({
  locale,
  icon,
  title,
  subtitle,
  verified,
  verifiedLabel,
  status,
  actions,
  meta,
  ariaLabel,
}: {
  locale: Locale;
  icon?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  verified?: boolean;
  verifiedLabel?: string;
  status?: string | null;
  actions?: ReactNode;
  meta?: DetailHeroMetaItem[];
  ariaLabel: string;
}) {
  return (
    <section className="ds-detail-hero" aria-label={ariaLabel}>
      <div className="ds-detail-hero-icon-panel" aria-hidden>
        <span className="ds-detail-hero-gold-stripe" />
        <span className="ds-detail-hero-icon-tile">
          <NavIcon name={icon ?? "record"} className="ds-detail-hero-icon" />
        </span>
      </div>
      <div className="ds-detail-hero-body">
        <div className="ds-detail-hero-title-row">
          <div className="ds-detail-hero-identity min-w-0">
            <h1 className="ds-detail-hero-title">{title}</h1>
            {subtitle || verified ? (
              <div className="ds-detail-hero-subtitle-row">
                {subtitle ? (
                  <p className="ds-detail-hero-subtitle">{subtitle}</p>
                ) : null}
                {verified ? (
                  <span
                    className="ds-detail-hero-verified"
                    title={verifiedLabel}
                    aria-label={verifiedLabel}
                  >
                    <NavIcon name="check" className="ds-detail-hero-verified-icon" />
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
          {actions ? <div className="ds-detail-hero-actions">{actions}</div> : null}
        </div>
        {meta?.length || status ? (
          <div className="ds-detail-hero-meta">
            {meta?.map((item, index) => (
              <div key={item.id} className="ds-detail-hero-meta-item">
                {index > 0 ? (
                  <span className="ds-detail-hero-meta-divider" aria-hidden />
                ) : null}
                <div className="ds-detail-hero-meta-content">
                  {item.icon ? (
                    <NavIcon
                      name={item.icon}
                      className="ds-detail-hero-meta-icon"
                    />
                  ) : null}
                  <div className="ds-detail-hero-meta-copy">
                    <span className="ds-detail-hero-meta-label">{item.label}</span>
                    <span
                      className={[
                        "ds-detail-hero-meta-value",
                        item.mono ? "font-mono" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {item.value === undefined ||
                      item.value === null ||
                      item.value === ""
                        ? "—"
                        : item.value}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {status ? (
              <div className="ds-detail-hero-meta-item ds-detail-hero-meta-status">
                {meta?.length ? (
                  <span className="ds-detail-hero-meta-divider" aria-hidden />
                ) : null}
                <StatusBadge status={status} locale={locale} />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
