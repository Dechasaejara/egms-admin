import Link from "next/link";
import type { ReactNode } from "react";
import { NavIcon } from "@/components/layout/NavIcon";

export function DetailBreadcrumbBar({
  backHref,
  parentLabel,
  currentLabel,
  entityCode,
  ariaLabel,
}: {
  backHref: string;
  parentLabel: string;
  currentLabel: ReactNode;
  entityCode?: string | null;
  ariaLabel: string;
}) {
  return (
    <nav className="ds-detail-breadcrumb" aria-label={ariaLabel}>
      <div className="ds-detail-breadcrumb-trail">
        <Link href={backHref} className="ds-detail-breadcrumb-back">
          <NavIcon name="arrowLeft" className="ds-detail-breadcrumb-back-icon" />
          <span className="ds-detail-breadcrumb-parent">{parentLabel}</span>
        </Link>
        <span className="ds-detail-breadcrumb-sep" aria-hidden>
          /
        </span>
        <span className="ds-detail-breadcrumb-current">{currentLabel}</span>
      </div>
      {entityCode ? (
        <span className="ds-detail-breadcrumb-code font-mono">{entityCode}</span>
      ) : null}
    </nav>
  );
}
