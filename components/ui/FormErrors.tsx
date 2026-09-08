"use client";

import { t, type Locale } from "@/lib/i18n";

export function FormErrors({
  locale,
  title,
  messages,
}: {
  locale: Locale;
  title?: string;
  messages?: string[];
}) {
  if (!title && !messages?.length) return null;
  return (
    <div className="form-errors" role="alert">
      <p className="form-errors-title">
        {title ?? t(locale, "validation.fixErrors")}
      </p>
      {messages?.length ? (
        <ul className="form-errors-list">
          {messages.map((message, index) => (
            <li key={`${index}-${message}`}>{message}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
