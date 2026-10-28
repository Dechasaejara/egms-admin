import Link from "next/link";
import { NavIcon } from "@/components/layout/NavIcon";
import { t, type Locale } from "@/lib/i18n";

export function DashboardPlatformCta({ locale }: { locale: Locale }) {
  return (
    <section className="card dashboard-lome-cta">
      <div className="dashboard-lome-cta-inner">
        <span className="icon-tile dashboard-lome-cta-icon" aria-hidden>
          <NavIcon name="audit" />
        </span>
        <h2 className="ui-section-title">{t(locale, "overview.platformCtaTitle")}</h2>
        <p className="ui-section-desc">{t(locale, "overview.platformCtaBody")}</p>
        <Link href="/audit" className="btn btn-primary dashboard-lome-cta-btn">
          {t(locale, "overview.platformCtaAction")}
          <NavIcon name="chevron" className="ui-icon-sm" />
        </Link>
      </div>
    </section>
  );
}
