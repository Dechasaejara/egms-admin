import { useId, type ComponentPropsWithoutRef, type ReactNode } from "react";

function cx(...parts: Array<string | false | 0 | 0n | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

type FieldChrome = {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  success?: boolean;
};

type TextFieldProps = FieldChrome & Omit<ComponentPropsWithoutRef<"input">, "size">;

export function TextField({
  label,
  hint,
  error,
  success = false,
  id,
  className,
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const messageId = `${fieldId}-message`;
  const describedBy = error || hint ? messageId : undefined;

  return (
    <div className="ds-field">
      {label ? (
        <label className="label" htmlFor={fieldId}>
          {label}
        </label>
      ) : null}
      <input
        id={fieldId}
        className={cx("field", error && "field-invalid", success && !error && "field-success", className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {error ? (
        <span id={messageId} className="field-message field-message-error">
          {error}
        </span>
      ) : hint ? (
        <span id={messageId} className="field-message">
          {hint}
        </span>
      ) : null}
    </div>
  );
}

type TextAreaProps = FieldChrome & ComponentPropsWithoutRef<"textarea">;

export function TextArea({
  label,
  hint,
  error,
  success = false,
  id,
  className,
  ...props
}: TextAreaProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const messageId = `${fieldId}-message`;
  const describedBy = error || hint ? messageId : undefined;

  return (
    <div className="ds-field">
      {label ? (
        <label className="label" htmlFor={fieldId}>
          {label}
        </label>
      ) : null}
      <textarea
        id={fieldId}
        className={cx("field", error && "field-invalid", success && !error && "field-success", className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {error ? (
        <span id={messageId} className="field-message field-message-error">
          {error}
        </span>
      ) : hint ? (
        <span id={messageId} className="field-message">
          {hint}
        </span>
      ) : null}
    </div>
  );
}
