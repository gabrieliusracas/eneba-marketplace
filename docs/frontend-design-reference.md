# Frontend design reference

## Stage C — Shared storefront UI

Source and scope — [Eneba public homepage](https://www.eneba.com/), inspected 2026-12-09 as a guest in isolated browser contexts. The live browser showed English EU and EUR. Chrome DevTools MCP supplied computed styles and desktop geometry. Playwright MCP checked responsive layouts and interactions. All dimensions below are CSS pixels. Content and navigation labels can vary by session.

### Measured desktop reference

Chrome DevTools used a 1440 × 900 viewport with 1425 px of usable width after the scrollbar.

| Area | Measurement |
| --- | --- |
| Canvas and type | Purple `#4618AC`, white `#FFFFFF`, Metropolis with Arial, Helvetica and sans-serif fallbacks. Body 16/24 px at weight 400. Metropolis faces at 400, 600 and 800 loaded. A sampled section heading computed to 30/37.5 px at weight 700. |
| Content alignment | Header max-width 1240 px with 20 px inline padding. Header content and the sampled main section align across a 1200 px content width, starting at x ≈ 113. Full-width navigation has its own centered inner alignment. |
| Header utility row | 20 px above and below a 57 px row. Brand mark 155 × 48 px, with 20 px before search. Locale settings sit after search, with wishlist, cart and account actions on the right. Account text 14/14 px at 600. |
| Navigation | 50 px high, starting at y = 97, on a full-width 25% black overlay. Text `#DCD8E6`, 16/16 px at 600. Sampled links have 10 px inline padding. Categories combines a menu glyph with a text label. |
| Search | 550 × 57 px outer field at desktop maximum. Transparent fill, 1 px white border and square corners. Input and placeholder white, 19/19 px at 800. Search glyph 24 × 24 px with 40 px input start padding reserved for the leading area. |
| Buttons | Sampled add-to-cart control uses yellow `#FAD318` with black text. Sampled secondary “Show all” link uses transparent fill and a 1 px white border. Both use square corners, 35 px height, 10 px inline padding and 15/15 px type at 800. Width varies with context. |
| Icons | Search, menu, wishlist and cart glyphs measure 24 × 24 px. Desktop wishlist and cart have 44 × 57 px hit areas. The sampled inactive category-arrow control uses `#9385B2`. |

### Observed responsive behavior

| Playwright sample | Result |
| --- | --- |
| 1440, 1200, 1100, 1024, 1023 px | Two rows with navigation and labeled account links. Search keeps its 55 px input height and shrinks from 528 px inner width at 1200 to 372 px at 1024. The desktop header scrolled out of view after a 450 px scroll. |
| 930 → 931 px | Header navigation hidden at 930 and visible at 931 in the tested Playwright viewport. This measures the rendered transition. |
| 900, 768, 767, 600, 390 px | One 56 px header row with a 55 px square menu control, a 100 × 31 px logo and compact search, wishlist, cart and account controls. Cart and account hit areas are 44 × 55 px. At 390 px the header stayed at the top after a 450 px scroll. |
| 320 px | Wishlist hidden. Menu, logo, search, cart and account remain. Document scroll width matched client width at the sampled sizes. |

- Desktop search is exposed as a combobox. Focus expanded it, typing revealed a clear control, and Escape collapsed it, cleared the query and moved focus off the field. Arrow Down set an active descendant in one run. Suggestion timing varied across runs.
- At 390 px, activating compact search opened a near-full-width input (370 × 55 px, 10 px side inset) and exposed a Close button. In one run, typing “Stardew” showed query suggestions and product results in a listbox.
- At 390 px, activating Menu revealed guest account links and locked body scrolling. Escape did not dismiss it in the sampled run. Desktop Categories was a link, and hovering it did not reveal the expected submenu in the sampled checks. Menu dismissal and the complete desktop submenu interaction remain unverified.

### Candidate project conventions

These are implementation proposals for review. The live measurements above are reference evidence.

| Candidate | Proposed use |
| --- | --- |
| Semantic color tokens | Start with the sampled purple canvas, white text, muted navigation text and yellow primary-action roles. Give the app its own brand and tune the palette and surface colors when the first pages are reviewed. |
| Type and spacing | Start with a 16/24 px body, a distinct 30 px desktop section-heading role, and 10/20 px spacing anchors. Use an owned or appropriately licensed sans-serif. Select font assets after checking rendering and licensing. |
| Layout | Use one mobile-first content container with a 1240 px starting cap and 20 px desktop gutters. Let the search field flex, with 550 px as a reference cap. Use 931 px as an initial test point and set the actual header breakpoint based on where our content fits. Target at least 44 px for shared icon actions and pair icons with accessible names. |
| Shared shell | One React layout can own the brand, catalog navigation, search, cart and account controls. Keep the primary routes available in compact mode. Use a short platform navigation based on the supported catalog values and omit the reference site's campaign links, wishlist and currency selector from the initial shell. |
| Search | Start with a labeled submit-to-catalog form. Keep the submitted query in the route and pass it as `q` to `GET /api/products`. Read `catalog.max_search_length` through `GET /api/settings`. The current catalog contract supports results directly, so suggestions can be evaluated separately. [Marketplace API](api.md) |
| Interaction | Give controls visible focus states. If the compact menu or search uses an overlay, provide an explicit close action, Escape and focus return. Use independent hover, disabled, pending and error styles as those controls are implemented. |

The 320 px wishlist cutoff, control state colors, and form-specific input styles were outside the measurements gathered here.

To recheck the reference, open the public homepage as a guest and inspect the header and search at 1440 px, then compare 931/930 and 390/320 px. At 390 px, open Menu and Search, type a public game title, and check Escape and the visible Close control.

## Frontend Foundation — implemented shell

- **Typography.** Plus Jakarta Sans is self-hosted as normal variable WOFF2 in Latin and Latin Extended subsets. The files are from `@fontsource-variable/plus-jakarta-sans` 5.3.1, with the SIL Open Font License 1.1 notice alongside them. The storefront uses 400 for body text, 600 for navigation, 700 for section headings, and 800 for search and the wordmark. [Fontsource distribution](https://www.npmjs.com/package/@fontsource-variable/plus-jakarta-sans/v/5.3.1) · [Typeface source](https://github.com/google/fonts/tree/main/ofl/plusjakartasans)
- **Icons.** Search, menu, close, cart, and account use individual Lucide React components at 24 px. Icon-only links and buttons have accessible names and at least 44 px hit areas. [Lucide React](https://lucide.dev/guide/react/)
- **Layout.** The Game Market wordmark and platform navigation use the sampled purple canvas, white text, muted navigation text, and yellow focus outline. The shared container uses 10 px compact gutters and 20 px desktop gutters. Below 931 px, the sticky header opens inline menu and search disclosures. Escape closes either disclosure and returns focus to its trigger. The desktop header scrolls with the page. Search submits to the catalog URL without a suggestion list.
- **Desktop measurement.** Chrome DevTools MCP at 1440 × 900 on local Compose measured a 1240 × 97 px header container, 50 px navigation bar, 550 × 57 px search field, and 24 × 24 px search icon. The local Latin WOFF2 loaded. Computed type was 16/24 px body, 30 px heading, and 19 px search.
- **Responsive verification.** Playwright MCP confirmed no horizontal document overflow at 1440, 931, 930, 390, or 320 px. Navigation changes from the desktop row at 931 px to a disclosure at 930 px. At 320 px, the platform link, search submission, reload, browser Back, and Escape focus return worked. Playwright also verified that search input survived a delayed settings failure and retry.
- **Scroll and glyph coverage.** With temporary test content and a 450 px scroll, the header top moved to −450 px at 1440 px and stayed at 0 px at 390 px. Keyboard activation of the skip link moved focus to main content at both widths. Rendering “Žaidimų rinka” triggered a local Latin Extended WOFF2 request.
