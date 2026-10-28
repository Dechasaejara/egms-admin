import type { ReactNode } from "react";
import { cx, themeSurface } from "@/components/theme";

export function Card({
  children,
  className,
  interactive = false,
  tone = "default",
  pad = false,
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  tone?: "default" | "ledger" | "queue";
  /** Standard body padding when the card has no CardHeader. */
  pad?: boolean;
}) {
  return (
    <section
      className={cx(
        themeSurface.card,
        pad && "ui-surface-pad",
        interactive && "card-interactive ui-lift",
        tone === "ledger" && "card-ledger",
        tone === "queue" && "card-queue",
        className,
      )}
    >
      {children}
    </section>
  );
}

/** Card shell with standard padding — prefer over `card p-5`. */
export function Surface({
  children,
  className,
  interactive = false,
  tone = "default",
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  tone?: "default" | "ledger" | "queue";
}) {
  return (
    <Card pad interactive={interactive} tone={tone} className={className}>
      {children}
    </Card>
  );
}

export function CardHeader({
  title,
  description,
  icon,
  actions,
  children,
  className,
}: {
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("card-header", className)}>
      {children ?? (
        <>
          <div className="card-heading">
            {icon ? <span className="icon-tile">{icon}</span> : null}
            <div className="min-w-0">
              {title ? <h2 className="ui-section-title card-title">{title}</h2> : null}
              {description ? <p className="ui-section-desc card-description">{description}</p> : null}
            </div>
          </div>
          {actions ? <div className="card-actions">{actions}</div> : null}
        </>
      )}
    </div>
  );
}

export function CardBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cx("card-body", className)}>{children}</div>;
}

export function CardFooter({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cx("card-footer", className)}>{children}</div>;
}
