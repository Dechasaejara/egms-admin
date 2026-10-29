"use client";

import { useId, useState } from "react";

export function SwitchField({
  name,
  label,
  description,
  defaultChecked = false,
  disabled = false,
  className = "",
  value = "on",
}: {
  name: string;
  label: string;
  description?: string;
  defaultChecked?: boolean;
  disabled?: boolean;
  className?: string;
  value?: string;
}) {
  const id = useId();
  const [checked, setChecked] = useState(defaultChecked);

  return (
    <div className={`switch-field ${className}`.trim()}>
      <div className="switch-field-copy">
        <span id={`${id}-label`} className="switch-field-label">
          {label}
        </span>
        {description ? <span className="switch-field-description">{description}</span> : null}
      </div>
      <label className="switch" htmlFor={id}>
        <input
          id={id}
          className="switch-input"
          type="checkbox"
          name={name}
          value={value}
          checked={checked}
          disabled={disabled}
          aria-labelledby={`${id}-label`}
          onChange={(event) => setChecked(event.target.checked)}
        />
        <span className="switch-track" aria-hidden="true">
          <span className="switch-thumb" />
        </span>
      </label>
    </div>
  );
}
