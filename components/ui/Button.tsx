"use client";

import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import {
  Button as AgencyButton,
  type ButtonSize as AgencyButtonSize,
  type ButtonVariant as AgencyButtonVariant,
} from "@dechasaejara/react";
import { PlusIcon } from "@/components/ui/PlusIcon";
import { t, type Locale } from "@/lib/i18n";

/** Crown UI hierarchy preserved for call sites; mapped onto Mehbub Button. */
export type ButtonVariant =
  | "primary"
  | "secondary"
  | "tertiary"
  | "ghost"
  | "danger"
  | "accent"
  | "create";

export type ButtonAppearance = "filled" | "outline" | "text";
export type ButtonLayout = "inline" | "full";
export type ButtonTone = "default" | "inverse";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

function cx(...parts: Array<string | false | undefined>) {
  return parts.filter(Boolean).join(" ");
}

function mapVariant(
  variant: ButtonVariant,
  appearance: ButtonAppearance,
): AgencyButtonVariant {
  if (appearance === "outline") return "outline";
  if (appearance === "text" || variant === "ghost") return "ghost";
  if (variant === "danger") return "destructive";
  if (variant === "accent") return "tinted";
  if (variant === "create") return "primary";
  if (variant === "secondary") return "secondary";
  if (variant === "tertiary") return "tertiary";
  return "primary";
}

function mapSize(size: ButtonSize): AgencyButtonSize {
  if (size === "xs" || size === "sm") return "sm";
  if (size === "lg" || size === "xl") return "lg";
  return "md";
}

function resolveAppearance(
  variant: ButtonVariant,
  appearance: ButtonAppearance | undefined,
): ButtonAppearance {
  if (appearance) return appearance;
  if (variant === "ghost") return "text";
  return "filled";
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
  iconOnly?: boolean;
  asChild?: boolean;
  children?: ReactNode;
};

export type ButtonProps = SharedProps &
  Omit<ComponentPropsWithoutRef<"button">, "children">;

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
  iconPosition = "end",
  iconOnly = false,
  asChild = false,
  children,
  className,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  const resolvedAppearance = resolveAppearance(variant, appearance);
  const agencyVariant = mapVariant(variant, resolvedAppearance);
  const leading = !asChild && iconPosition !== "end" ? icon : undefined;
  const trailing = !asChild && iconPosition === "end" ? icon : undefined;

  return (
    <AgencyButton
      type={asChild ? undefined : type}
      variant={agencyVariant}
      size={mapSize(size)}
      loading={loading}
      loadingText={loadingLabel}
      leadingIcon={leading}
      trailingIcon={trailing}
      iconOnly={iconOnly}
      fullWidth={layout === "full"}
      asChild={asChild}
      disabled={disabled}
      className={cx(
        variant === "create" && "create-btn",
        variant === "create" && compact && "agency-data-grid-create-btn",
        tone === "inverse" && "btn-tone-inverse",
        className,
      )}
      data-tone={tone === "inverse" ? "inverse" : undefined}
      data-size={size}
      data-appearance={variant === "create" ? "filled" : resolvedAppearance}
      data-egms-variant={variant}
      {...props}
    >
      {children}
    </AgencyButton>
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
  const agencyVariant = mapVariant(variant, resolvedAppearance);
  const leading = iconPosition !== "end" ? icon : undefined;
  const trailing = iconPosition === "end" ? icon : undefined;

  return (
    <AgencyButton
      variant={agencyVariant}
      size={mapSize(size)}
      leadingIcon={leading}
      trailingIcon={trailing}
      fullWidth={layout === "full"}
      asChild
      className={cx(
        variant === "create" && "create-btn",
        variant === "create" && compact && "agency-data-grid-create-btn",
        tone === "inverse" && "btn-tone-inverse",
        className,
      )}
      data-tone={tone === "inverse" ? "inverse" : undefined}
      data-size={size}
      data-appearance={variant === "create" ? "filled" : resolvedAppearance}
      data-egms-variant={variant}
    >
      <Link {...props}>{children}</Link>
    </AgencyButton>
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

/** Pending-aware submit/action control (egms forms). */
export function ActionButton({
  locale,
  pending,
  children,
  variant = "primary",
  layout = "full",
  className,
  label,
  pendingLabel,
  type = "submit",
  disabled,
}: {
  locale: Locale;
  pending: boolean;
  children: ReactNode;
  variant?: ButtonVariant;
  layout?: ButtonLayout;
  className?: string;
  label?: string;
  pendingLabel?: string;
  type?: "submit" | "button";
  disabled?: boolean;
}) {
  return (
    <Button
      type={type}
      variant={variant}
      layout={layout}
      className={className}
      disabled={disabled}
      loading={pending}
      loadingLabel={pendingLabel ?? t(locale, "common.working")}
      aria-label={label}
    >
      {children}
    </Button>
  );
}
