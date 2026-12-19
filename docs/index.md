# Collage Studio behavior notes

## Page behavior (`pageType`)

Each page has a `pageType` (`fit` or `scroll`) and a `height` (px). These are edited in the properties panel under **Page settings > Page behavior**.

### `fit` (Fits screen)

- Intended for single-screen pages (posters, hero/splash layouts).
- The editor artboard height is the **active breakpoint height**.
- Export/preview renders the page locked to the viewport:
  - `body` does not scroll vertically.
  - `main` fills the viewport (`min-height: 100vh`) and uses the breakpoint/page aspect ratio.
- `page.height` is not used by `fit`.

### `scroll` (Scrolling)

- Intended for pages longer than the viewport.
- The editor artboard height is **`page.height`** (px). The artboard width still comes from the active breakpoint.
- The editor shows a dashed **fold** line at the active breakpoint height so you can see what is above/below the initial viewport.
- Export/preview renders a normal vertically scrolling page:
  - `body` can scroll vertically.
  - `main` uses `min-height: <page.height>px`.
- `page.height` is a single value per page (not per breakpoint).

## Breakpoints and layout

- Breakpoints control responsive canvas width/height (`width`/`height`) and are switched from the top bar.
- Element layouts are stored per breakpoint (`layouts[bpId]`) and edited independently at each breakpoint.
- Element position/size values are percentages of the page/frame by default (`%`), with optional `px` units.
- For `scroll` pages, Y/height percent calculations use the page's active artboard height (`page.height`) instead of the breakpoint height.

## Editor view

- The canvas viewport can pan/zoom; **Fit to screen** fits the current artboard (breakpoint width x active page height).
- Changing page, breakpoint, page type, or page height refits the canvas view to the new artboard size.

## Export / preview

- Preview and ZIP export generate HTML that applies layout rules inside per-breakpoint media queries.
- Page links navigate between exported pages; in preview they switch pages in-app.
- Hover effects and animations are applied in preview/export (not the editor canvas interaction state).
