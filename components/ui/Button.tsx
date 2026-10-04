"use client";

import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { Spinner } from "@/components/ui/Feedback";
import { PlusIcon } from "@/components/ui/PlusIcon";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "accent" | "create";
export type ButtonLayout = "inline" | "full";
export type ButtonTone = "default" | "inverse";
export type ButtonSize = "sm" | "md" | "lg";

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

function sizeClasses(size: ButtonSize) {
  if (size === "sm") return "btn-sm";
  if (size === "lg") return "btn-lg";
  return undefined;
}

type SharedProps = {
  variant?: ButtonVariant;
  layout?: ButtonLayout;
  tone?: ButtonTone;
  size?: ButtonSize;
  compact?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
  children?: ReactNode;
};

export type ButtonProps = SharedProps &
  Omit<ComponentPropsWithoutRef<"button">, "children">;

function ButtonContent({
  variant,
  loading,
  loadingLabel,
  icon,
  children,
}: Pick<SharedProps, "variant" | "loading" | "loadingLabel" | "icon" | "children">) {
  if (loading) {
    return (
      <>
        <Spinner className="spinner spinner-inline" />
        {loadingLabel ? <span className="btn-label">{loadingLabel}</span> : null}
      </>
    );
  }

  return (
    <>
      {icon ? (
        <span className={variant === "create" ? "create-btn-icon" : "btn-icon"} aria-hidden>
          {icon}
        </span>
      ) : null}
      {children ? <span className="btn-label">{children}</span> : null}
    </>
  );
}

export function Button({
  variant = "primary",
  layout = "inline",
  tone = "default",
  size = "md",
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
      className={cx(
        variantClasses(variant, compact),
        layoutClasses(layout),
        sizeClasses(size),
        className,
      )}
      data-tone={tone === "inverse" ? "inverse" : undefined}
      disabled={disabled || loading}
      aria-busy={loading || props["aria-busy"]}
      {...props}
    >
      <ButtonContent
        variant={variant}
        loading={loading}
        loadingLabel={loadingLabel}
        icon={icon}
      >
        {children}
      </ButtonContent>
    </button>
  );
}

export type ButtonLinkProps = SharedProps &
  Omit<ComponentPropsWithoutRef<typeof Link>, "children">;

export function ButtonLink({
  variant = "primary",
  layout = "inline",
  tone = "default",
  size = "md",
  compact = false,
  icon,
  children,
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={cx(
        variantClasses(variant, compact),
        layoutClasses(layout),
        sizeClasses(size),
        className,
      )}
      data-tone={tone === "inverse" ? "inverse" : undefined}
      {...props}
    >
      <ButtonContent variant={variant} icon={icon}>{children}</ButtonContent>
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
