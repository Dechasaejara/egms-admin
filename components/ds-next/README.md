# `components/ds-next/`

Check `@dechasaejara/react` first. Reuse existing design-system components. Add a file here only when a primitive is truly missing from that package.

This folder currently contains the Stitch token CSS bridge (`tokens.css`) and this note. Do not recreate Button, Card, DataGrid, or other published components here.

Import `tokens.css` from `app/globals.css`. Tokens are `--stitch-*` variables only. They do not override EGMS `--primary` defaults.

## Reuse from `@dechasaejara/react`

- `AppShell`
- `DataGrid`
- `FormModal`
- `ConfirmDialog`
- `KpiWidget`
- `ThemeSwitcher`
- `AdminStatusBadge`
- `AdminEmptyState`
- `Button`
- `Input`
- `Select`
- `Dialog`
- `Card`

Also reuse other published exports as they already exist in the package (`TextField`, `DropdownField`, `PageHeader`, and similar). If a Stitch control is still missing after that check, stop and ask for a design-system publish rather than forking it locally.
