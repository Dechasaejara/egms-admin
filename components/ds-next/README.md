# `components/ds-next/`

Check `@dechasaejara/react` first. Reuse existing design-system components. Add a file here only when a primitive is truly missing from that package.

## Tokens

- `tokens.css` — Ministry of Revenues Stitch palette (`--stitch-*`), light + dark
- Imported from `app/globals.css`

## Detail-page primitives (Batch 1)

Extraction-ready upgraded Stitch anatomy for registry (and later domain) detail pages:

| Primitive | Role |
| --- | --- |
| `DetailBreadcrumbBar` | Back link + `List / Entity` + right-aligned mono code |
| `DetailHeroCard` | Navy gradient icon panel, gold stripe, verified seal, outlined Edit, metadata dividers, status pill |
| `DetailSummaryStrip` | 4-accent KPI cards with 4px bottom bar + optional click-to-tab |
| `DetailOverviewSplit` / `DetailOverviewCard` | 8/4 overview metadata grid host with dot-grid + watermark |
| `DetailLifecyclePanel` | Gold-tabbed lifecycle timeline, status callout, workflow actions slot |
| `DetailTabTableCard` | Full-width secondary-tab table shell with “N records shown” |
| `selectDetailTab` | KPI → segmented tab bridge (`egms:detail-tab-select`) |

Styles live in `detail-pages.css`. Segmented tabs restyle `DetailSectionTabs` / `TabRail variant="detail-section"` under `.detail-layout--record`.

## Reuse from `@dechasaejara/react`

Prefer package exports already in use elsewhere in this app: shell, data grid, form modal, confirm dialog, KPI widget, theme switcher, status badge, empty state, button, input, select, dialog, and card.

Do not fork those locally. If a Stitch control is still missing after checking the package, stop and ask for a design-system publish.
