import { NavIcon } from "@/components/layout/NavIcon";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";

export function DashboardPlatformCta({ locale }: { locale: Locale }) {
  return (
    <Card pad variant="outlined" className="dashboard-lome-cta">
      <div className="dashboard-lome-cta-inner">
        <span className="icon-tile dashboard-lome-cta-icon" aria-hidden>
          <NavIcon name="audit" />
        </span>
        <h2 className="ui-section-title">{t(locale, "overview.platformCtaTitle")}</h2>
        <p className="ui-section-desc">{t(locale, "overview.platformCtaBody")}</p>
        <ButtonLink href="/audit" variant="primary" className="dashboard-lome-cta-btn">
          {t(locale, "overview.platformCtaAction")}
          <NavIcon name="chevron" className="ui-icon-sm" />
        </ButtonLink>
      </div>
    </Card>
  );
}
