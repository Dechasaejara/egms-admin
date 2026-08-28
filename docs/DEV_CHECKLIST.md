# EGMS Admin — development checklist

Use this before merging UI or workflow changes. The same rules are in `.cursor/rules/egms-admin-ui.mdc` and `npm run check:ui`.

## 1. Single source of theme

- [ ] Colors, fonts, radius, and focus rings come from CSS variables in `app/globals.css` (`--brand`, `--ink`, `--surface`, …) mapped in `@theme`.
- [ ] Use token utilities (`bg-surface`, `text-ink`, `border-hairline`) or shared classes (`.btn`, `.field`, `.card`, `.badge`, `.gov-stripe`).
- [ ] No hex/rgb in `.ts`/`.tsx`. No Tailwind default gray palettes (`zinc`, `slate`, `neutral`).
- [ ] Primary button text uses `--on-brand`, not a one-off white.

## 2. Consistent translation

- [ ] **Chrome** (nav, buttons, titles, empty states, errors from this app) uses `t(locale, "key")` from `lib/i18n`. English and Amharic dictionaries stay in sync (same keys).
- [ ] Locale is `en` | `am`, stored in `egms_locale`, and `<html lang>` matches.
- [ ] **Data** is bilingual: `nameEn`/`nameAm` (and brand/description pairs) via `BilingualField`. Never collect only English.
- [ ] Lists and switchers show both names with `BilingualName`. Geography selects show EN and AM.
- [ ] Gateway error messages may stay in the API language; do not invent a second copy of business errors.

## 3. Mobile responsive

- [ ] Usable at 375px width: no clipped header, no page-level horizontal scroll.
- [ ] Navigation is available on small screens (drawer or equivalent), not `hidden md:flex` only.
- [ ] Tables sit in a horizontal scroller (`.table-scroll`). Primary actions wrap; page headers stack.
- [ ] Interactive controls are at least 44px tall on small viewports (`.btn`, `.field`).
- [ ] Org switcher and locale control shrink/wrap; they do not overflow the header.

## 4. Layout and components

- [ ] New screens use `PageHeader`, `DataTable` or `.card`, `StatusBadge`, `WorkflowForm` / `MutationForm` — do not restyle from scratch.
- [ ] Forms use `.field` + `.label` (or `Field` / `BilingualField`).
- [ ] Empty, error, and success states use the shared helpers.

## 5. Workflows and API

- [ ] Status actions match live OpenAPI; do not invent states.
- [ ] Destructive transitions (close, revoke, destroy, reject) confirm and send `reason` when the DTO allows it.
- [ ] All gateway calls go through `lib/api`. No `localStorage` tokens.

## 6. Accessibility

- [ ] Form controls have visible labels (not placeholder-only).
- [ ] Icon-only buttons have `aria-label`.
- [ ] Focus ring remains the brand token; do not remove outlines.

## 7. Data fetching and mutations

- [ ] Server reads go through `query` / `queryRecord` / `queryPublic` in `lib/query.ts`. Do not `.catch(() => [])` and pretend the list is empty.
- [ ] Primary page data renders `PageFailure` (or `notFound` for 404). Secondary widgets render `SectionFailure`.
- [ ] Mutations go through `runMutation` / `runRedirect` and `useActionState` (`MutationForm` or `WorkflowForm`). Show pending + gateway error text. Do not swallow `redirect()`.
- [ ] New routes include loading UI (`app/(app)/loading.tsx` or a `Suspense` fallback) so navigation is not a blank wait.

## 8. Verify

- [ ] Server reads go through `query` / `queryRecord` / `queryPublic` in `lib/query.ts`. Do not `.catch(() => [])` and pretend the list is empty.
- [ ] Primary page data renders `PageFailure` (or `notFound` for 404). Secondary widgets render `SectionFailure`.
- [ ] Mutations go through `runMutation` / `runRedirect` and `useActionState` (`MutationForm` or `WorkflowForm`). Show pending + gateway error text. Do not swallow `redirect()`.
- [ ] New routes include loading UI (`app/(app)/loading.tsx` or a `Suspense` fallback) so navigation is not a blank wait.

```bash
npm run check:ui
npm run build
```

Then resize to ~375px and one desktop width: login, overview, one list, one bilingual form, one destructive confirm.
