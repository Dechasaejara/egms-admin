export type ClientValidationResult =
  | { ok: true }
  | { ok: false; messages: string[] };

export function clientValidation(messages: string[]): ClientValidationResult {
  return messages.length ? { ok: false, messages } : { ok: true };
}

export function formFieldValue(form: HTMLFormElement, name: string): string {
  const field = form.elements.namedItem(name);
  if (field instanceof RadioNodeList) {
    return String(field.value ?? "").trim();
  }
  if (
    field instanceof HTMLInputElement ||
    field instanceof HTMLSelectElement ||
    field instanceof HTMLTextAreaElement
  ) {
    return field.value.trim();
  }
  return String(new FormData(form).get(name) ?? "").trim();
}

export function requireFormFields(
  form: HTMLFormElement,
  fields: Array<{ name: string; message: string }>,
): ClientValidationResult {
  const messages: string[] = [];
  for (const field of fields) {
    if (!formFieldValue(form, field.name)) {
      messages.push(field.message);
    }
  }
  return clientValidation(messages);
}

export function requirePositiveFormNumber(
  form: HTMLFormElement,
  name: string,
  message: string,
): ClientValidationResult {
  const value = Number(formFieldValue(form, name));
  if (!Number.isFinite(value) || value < 1) {
    return { ok: false, messages: [message] };
  }
  return { ok: true };
}

export function parseJsonFormField(
  form: HTMLFormElement,
  name: string,
  invalidMessage: string,
): { ok: true; value: unknown } | ClientValidationResult {
  const raw = formFieldValue(form, name);
  try {
    return { ok: true, value: JSON.parse(raw || "null") };
  } catch {
    return { ok: false, messages: [invalidMessage] };
  }
}
