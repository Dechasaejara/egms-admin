import type { ComponentPropsWithoutRef, ReactNode } from "react";
import {
  Card as AgencyCard,
  type CardVariant,
  CardDescription as AgencyCardDescription,
  CardHeader as AgencyCardHeader,
  CardTitle as AgencyCardTitle,
} from "@dechasaejara/react";
import { cx } from "@/components/theme";

type CardShellProps = {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  tone?: "default" | "ledger" | "queue";
  /** Standard body padding when the card has no CardHeader. */
  pad?: boolean;
  variant?: CardVariant;
  asChild?: boolean;
} & Omit<ComponentPropsWithoutRef<"section">, "children">;

/**
 * Thin EGMS wrapper around Mehbub Card.
 * Surface/border/shadow come from `.agency-card` + design-style presets —
 * do not re-paint elevation in local CSS.
 */
export function Card({
  children,
  className,
  interactive = false,
  tone = "default",
  pad = false,
  variant = "default",
  asChild = false,
  ...rest
}: CardShellProps) {
  return (
    <AgencyCard
      {...rest}
      asChild={asChild}
      interactive={interactive}
      variant={variant === "default" ? "outlined" : variant}
      padding={pad ? "md" : "none"}
      className={cx(
        /* `card` kept for legacy layout selectors; paint comes from `.agency-card`. */
        "card",
        "egms-card",
        interactive && "card-interactive",
        interactive && "egms-card--interactive",
        tone === "ledger" && "card-ledger",
        tone === "ledger" && "egms-card--ledger",
        tone === "queue" && "card-queue",
        tone === "queue" && "egms-card--queue",
        className,
      )}
    >
      {children}
    </AgencyCard>
  );
}

/** Card shell with standard padding — prefer over bare Crown card + pad classes. */
export function Surface({
  children,
  className,
  interactive = false,
  tone = "default",
  variant = "outlined",
  asChild = false,
  ...rest
}: Omit<CardShellProps, "pad">) {
  return (
    <Card
      pad
      interactive={interactive}
      tone={tone}
      variant={variant}
      asChild={asChild}
      className={className}
      {...rest}
    >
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
    <AgencyCardHeader className={cx("card-header", className)}>
      {children ?? (
        <>
          <div className="card-heading">
            {icon ? <span className="icon-tile">{icon}</span> : null}
            <div className="min-w-0">
              {title ? (
                <AgencyCardTitle as="h2" className="ui-section-title card-title">
                  {title}
                </AgencyCardTitle>
              ) : null}
              {description ? (
                <AgencyCardDescription className="ui-section-desc card-description">
                  {description}
                </AgencyCardDescription>
              ) : null}
            </div>
          </div>
          {actions ? <div className="card-actions">{actions}</div> : null}
        </>
      )}
    </AgencyCardHeader>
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
