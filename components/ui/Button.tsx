"use client";

import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { Spinner } from "@/components/ui/Feedback";
import { PlusIcon } from "@/components/ui/PlusIcon";

export type ButtonVariant = "primary" | "ghost" | "danger" | "create";
export type ButtonLayout = "inline" | "full";

function cx(...parts: Array<string | false | undefined>) {
  return parts.filter(Boolean).join(" ");
}

function variantClasses(variant: ButtonVariant, compact?: boolean) {
  if (variant === "create") {
    return cx("create-btn", compact && "data-grid-create-btn");
  }
  return cx("btn", `btn-${variant}`);
}

function layoutClasses(layout: ButtonLayout) {
  return layout === "full" ? "w-full sm:w-auto" : undefined;
}

function renderIcon(variant: ButtonVariant, icon: ReactNode) {
  if (variant === "create") {
    return <span className="create-btn-icon">{icon}</span>;
  }
  return icon;
}

type SharedProps = {
  variant?: ButtonVariant;
  layout?: ButtonLayout;
  compact?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
  children?: ReactNode;
};

export type ButtonProps = SharedProps &
  Omit<ComponentPropsWithoutRef<"button">, "children">;

export function Button({
  variant = "primary",
  layout = "inline",
  compact = false,
  loading = false,
  loadingLabel,
  icon,
  children,
  className,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(variantClasses(variant, compact), layoutClasses(layout), className)}
      disabled={disabled || loading}
      aria-busy={loading || props["aria-busy"]}
      {...props}
    >
      {loading ? (
        <>
          <Spinner className="spinner spinner-inline" />
          {loadingLabel ? <span>{loadingLabel}</span> : null}
        </>
      ) : (
        <>
          {icon ? renderIcon(variant, icon) : null}
          {children}
        </>
      )}
    </button>
  );
}

export type ButtonLinkProps = SharedProps &
  Omit<ComponentPropsWithoutRef<typeof Link>, "children">;

export function ButtonLink({
  variant = "primary",
  layout = "inline",
  compact = false,
  icon,
  children,
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={cx(variantClasses(variant, compact), layoutClasses(layout), className)}
      {...props}
    >
      {icon ? renderIcon(variant, icon) : null}
      {children}
    </Link>
  );
}

export function CreateButton({
  children,
  compact = false,
  layout = "inline",
  icon = <PlusIcon />,
  ...props
}: Omit<ButtonProps, "variant" | "icon"> & { icon?: ReactNode }) {
  return (
    <Button variant="create" compact={compact} layout={layout} icon={icon} {...props}>
      {children}
    </Button>
  );
}

export function CreateLink({
  children,
  compact = false,
  layout = "inline",
  icon = <PlusIcon />,
  ...props
}: Omit<ButtonLinkProps, "variant" | "icon"> & { icon?: ReactNode }) {
  return (
    <ButtonLink variant="create" compact={compact} layout={layout} icon={icon} {...props}>
      {children}
    </ButtonLink>
  );
}
