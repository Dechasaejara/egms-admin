"use client";

import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { Spinner } from "@/components/ui/Feedback";
import { PlusIcon } from "@/components/ui/PlusIcon";

/** Crown UI hierarchy: primary → accent actions; secondary/tertiary → alternatives; ghost/text → low emphasis; danger → destructive. */
export type ButtonVariant =
  | "primary"
  | "secondary"
  | "tertiary"
  | "ghost"
  | "danger"
  | "accent"
  | "create";

/** Filled (default), outline, or text-only — matches Crown filled / outlined / text rows. */
export type ButtonAppearance = "filled" | "outline" | "text";

export type ButtonLayout = "inline" | "full";
export type ButtonTone = "default" | "inverse";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

function cx(...parts: Array<string | false | undefined>) {
  return parts.filter(Boolean).join(" ");
}

function resolveAppearance(
  variant: ButtonVariant,
  appearance: ButtonAppearance | undefined,
): ButtonAppearance {
  if (appearance) return appearance;
  if (variant === "ghost") return "text";
  return "filled";
}

function variantClasses(variant: ButtonVariant, compact?: boolean) {
  if (variant === "create") {
    return cx("create-btn", compact && "data-grid-create-btn");
  }
  return cx("btn", `btn-${variant}`);
}

function appearanceClasses(variant: ButtonVariant, appearance: ButtonAppearance) {
  if (variant === "create" || variant === "accent") return undefined;
  if (appearance === "outline") return "btn-outline";
  if (appearance === "text") return variant === "ghost" ? undefined : "btn-text";
  return undefined;
}

function layoutClasses(layout: ButtonLayout) {
  return layout === "full" ? "w-full min-[480px]:w-auto" : undefined;
}

function sizeClasses(variant: ButtonVariant, size: ButtonSize) {
  if (variant === "create" && size === "md") return undefined;
  if (size === "md") return undefined;
  return `btn-${size}`;
}

type SharedProps = {
  variant?: ButtonVariant;
  appearance?: ButtonAppearance;
  layout?: ButtonLayout;
  tone?: ButtonTone;
  size?: ButtonSize;
  compact?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  children?: ReactNode;
};

export type ButtonProps = SharedProps &
  Omit<ComponentPropsWithoutRef<"button">, "children">;

function ButtonContent({
  variant,
  loading,
  loadingLabel,
  icon,
  iconPosition = "start",
  children,
}: Pick<
  SharedProps,
  "variant" | "loading" | "loadingLabel" | "icon" | "iconPosition" | "children"
>) {
  if (loading) {
    return (
      <>
        <Spinner className="spinner spinner-inline" />
        {loadingLabel ? <span className="btn-label">{loadingLabel}</span> : null}
      </>
    );
  }

  const iconEl = icon ? (
    <span className={variant === "create" ? "create-btn-icon" : "btn-icon"} aria-hidden>
      {icon}
    </span>
  ) : null;

  return (
    <>
      {icon && iconPosition === "start" ? iconEl : null}
      {children ? <span className="btn-label">{children}</span> : null}
      {icon && iconPosition === "end" ? iconEl : null}
    </>
  );
}

export function Button({
  variant = "primary",
  appearance,
  layout = "inline",
  tone = "default",
  size = "md",
  compact = false,
  loading = false,
  loadingLabel,
  icon,
  iconPosition = "start",
  children,
  className,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  const resolvedAppearance = resolveAppearance(variant, appearance);

  return (
    <button
      type={type}
      className={cx(
        variantClasses(variant, compact),
        appearanceClasses(variant, resolvedAppearance),
        sizeClasses(variant, size),
        layoutClasses(layout),
        className,
      )}
      data-tone={tone === "inverse" ? "inverse" : undefined}
      data-size={size}
      data-appearance={variant === "create" ? "filled" : resolvedAppearance}
      disabled={disabled || loading}
      aria-busy={loading || props["aria-busy"]}
      {...props}
    >
      <ButtonContent
        variant={variant}
        loading={loading}
        loadingLabel={loadingLabel}
        icon={icon}
        iconPosition={iconPosition}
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
  appearance,
  layout = "inline",
  tone = "default",
  size = "md",
  compact = false,
  icon,
  iconPosition = "start",
  children,
  className,
  ...props
}: ButtonLinkProps) {
  const resolvedAppearance = resolveAppearance(variant, appearance);

  return (
    <Link
      className={cx(
        variantClasses(variant, compact),
        appearanceClasses(variant, resolvedAppearance),
        sizeClasses(variant, size),
        layoutClasses(layout),
        className,
      )}
      data-tone={tone === "inverse" ? "inverse" : undefined}
      data-size={size}
      data-appearance={variant === "create" ? "filled" : resolvedAppearance}
      {...props}
    >
      <ButtonContent variant={variant} icon={icon} iconPosition={iconPosition}>
        {children}
      </ButtonContent>
    </Link>
  );
}

export function CreateButton({
  children,
  compact = false,
  layout = "inline",
  size = "md",
  icon = <PlusIcon />,
  ...props
}: Omit<ButtonProps, "variant" | "icon"> & { icon?: ReactNode }) {
  return (
    <Button
      variant="create"
      compact={compact}
      layout={layout}
      size={size}
      icon={icon}
      {...props}
    >
      {children}
    </Button>
  );
}

export function CreateLink({
  children,
  compact = false,
  layout = "inline",
  size = "md",
  icon = <PlusIcon />,
  ...props
}: Omit<ButtonLinkProps, "variant" | "icon"> & { icon?: ReactNode }) {
  return (
    <ButtonLink
      variant="create"
      compact={compact}
      layout={layout}
      size={size}
      icon={icon}
      {...props}
    >
      {children}
    </ButtonLink>
  );
}
