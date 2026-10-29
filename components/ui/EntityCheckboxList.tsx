import { t, type Locale } from "@/lib/i18n";

export function EntityCheckboxList({
  locale,
  name,
  label,
  options,
  emptyKey = "licenses.noLinkedOptions",
  selected,
}: {
  locale: Locale;
  name: string;
  label: string;
  options: { value: string; label: string }[];
  emptyKey?: string;
  selected?: string[];
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-ink">{label}</legend>
      {options.length === 0 ? (
        <p className="text-sm text-ink-soft">{t(locale, emptyKey)}</p>
      ) : (
        <ul className="max-h-48 space-y-2 overflow-y-auto rounded-[var(--radius-card)] border border-line p-3">
          {options.map((option) => (
            <li key={option.value}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                <input
                  className="size-4 shrink-0"
                  type="checkbox"
                  name={name}
                  value={option.value}
                  defaultChecked={selected?.includes(option.value)}
                />
                <span>{option.label}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
