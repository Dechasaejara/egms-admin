import type { ReactNode } from "react";

function cx(...parts: Array<string | false | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function Card({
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
    <section
      className={cx(
        "card",
        interactive && "card-interactive",
        tone === "ledger" && "card-ledger",
        tone === "queue" && "card-queue",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("card-header", className)}>
      {children ?? (
        <>
          <div className="min-w-0">
            {title ? <h2 className="card-title">{title}</h2> : null}
            {description ? <p className="card-description">{description}</p> : null}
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
