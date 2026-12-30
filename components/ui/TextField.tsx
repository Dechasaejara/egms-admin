"use client";

import type { ComponentPropsWithoutRef, ReactNode } from "react";
import {
  Input,
  TextArea as AgencyTextArea,
} from "@dechasaejara/react";

type FieldChrome = {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  success?: boolean;
};

function asText(node: ReactNode): string | undefined {
  if (node == null || node === false) return undefined;
  if (typeof node === "string" || typeof node === "number") return String(node);
  return undefined;
}

type TextFieldProps = FieldChrome & Omit<ComponentPropsWithoutRef<"input">, "size">;

function requiredLabel(label: string | undefined, required?: boolean) {
  if (!label) return undefined;
  return required ? `${label} *` : label;
}

export function TextField({
  label,
  hint,
  error,
  success = false,
  className,
  optional,
  ...props
}: TextFieldProps & { optional?: boolean }) {
  const textLabel = asText(label) ?? (label ? String(label) : undefined);
  const isRequired = Boolean(props.required);
  return (
    <Input
      label={requiredLabel(textLabel, isRequired)}
      hint={asText(hint)}
      error={asText(error)}
      className={className}
      data-success={success && !error ? "true" : undefined}
      optional={optional ?? Boolean(textLabel && !isRequired)}
      {...props}
    />
  );
}

type TextAreaProps = FieldChrome & ComponentPropsWithoutRef<"textarea">;

export function TextArea({
  label,
  hint,
  error,
  success = false,
  className,
  optional,
  ...props
}: TextAreaProps & { optional?: boolean }) {
  const textLabel = asText(label) ?? (label ? String(label) : undefined);
  const isRequired = Boolean(props.required);
  return (
    <AgencyTextArea
      label={requiredLabel(textLabel, isRequired)}
      hint={asText(hint)}
      error={asText(error)}
      className={className}
      data-success={success && !error ? "true" : undefined}
      optional={optional ?? Boolean(textLabel && !isRequired)}
      {...props}
    />
  );
}
