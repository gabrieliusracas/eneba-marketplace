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
| Search | Keep the submitted query in the catalog route and pass it as `q` to `GET /api/products`. Read `catalog.max_search_length` through `GET /api/settings`. Use the same catalog endpoint for product suggestions. [Marketplace API](api.md) |
| Interaction | Give controls visible focus states. If the compact menu or search uses an overlay, provide an explicit close action, Escape and focus return. Use independent hover, disabled, pending and error styles as those controls are implemented. |

The 320 px wishlist cutoff, control state colors, and form-specific input styles were outside the measurements gathered here.

To recheck the reference, open the public homepage as a guest and inspect the header and search at 1440 px, then compare 931/930 and 390/320 px. At 390 px, open Menu and Search, type a public game title, and check Escape and the visible Close control.

## Frontend Foundation — implemented shell

- **Typography.** Plus Jakarta Sans is self-hosted as normal variable WOFF2 in Latin and Latin Extended subsets. The files are from `@fontsource-variable/plus-jakarta-sans` 5.3.1, with the SIL Open Font License 1.1 notice alongside them. The storefront uses 400 for body text, 600 for navigation, 700 for section headings, and 800 for search and the wordmark. [Fontsource distribution](https://www.npmjs.com/package/@fontsource-variable/plus-jakarta-sans/v/5.3.1) · [Typeface source](https://github.com/google/fonts/tree/main/ofl/plusjakartasans)
- **Icons.** Search, menu, close, cart, and account use individual Lucide React components at 24 px. Icon-only links and buttons have accessible names and at least 44 px hit areas. [Lucide React](https://lucide.dev/guide/react/)
- **Layout.** The Game Market wordmark and platform navigation use the sampled purple canvas, white text, muted navigation text, and the shared white focus outline. The shared container caps at 1240 px including 20 px gutters on both sides at every width. Below 931 px, the sticky header opens inline menu and search disclosures. Escape closes either disclosure and returns focus to its trigger. The desktop header scrolls with the page. Search submits to the catalog URL without a suggestion list.
- **Desktop measurement.** Chrome DevTools MCP at 1440 × 900 on local Compose measured a 1240 × 97 px header container, 50 px navigation bar, 550 × 57 px search field, and 24 × 24 px search icon. The local Latin WOFF2 loaded. Computed type was 16/24 px body, 30 px heading, and 19 px search.
- **Responsive verification.** Playwright MCP confirmed no horizontal document overflow at 1440, 931, 930, 390, or 320 px. Navigation changes from the desktop row at 931 px to a disclosure at 930 px. At 320 px, the platform link, search submission, reload, browser Back, and Escape focus return worked. Playwright also verified that search input survived a delayed settings failure and retry.
- **Scroll and glyph coverage.** With temporary test content and a 450 px scroll, the header top moved to −450 px at 1440 px and stayed at 0 px at 390 px. Keyboard activation of the skip link moved focus to main content at both widths. Rendering “Žaidimų rinka” triggered a local Latin Extended WOFF2 request.

## Product cards and results grids

Guest inspection on 2026-12-10 used Chrome DevTools MCP for computed card styles and Playwright MCP for viewport comparisons. This sample covers a visible product grid on each page. Other sections and personalized layouts can vary. [Eneba homepage](https://www.eneba.com/) · [Eneba games listing](https://www.eneba.com/store/games)

### Reference measurements

| Area | Observed geometry and style |
| --- | --- |
| Desktop card | At 1440 px the sampled catalog grid had four 225 px tracks in 960 px of available width. Its first card was 225 × 459 px, with a square 1 px mint border on a cashback item and a dark purple `#1F0A4D` surface. The 223 × 312 px cover image used `object-fit: cover` and was clipped to a 252 px visible area. |
| Product information | The desktop platform strip was 22 px high with a translucent black background and 10 px bold text. The title used 12/18 px at weight 800. The Global region label was uppercase green, and the 12 px “From” label used muted lavender. The information area used 15 px inline padding. |
| Grid spacing | Both sampled desktop grids used 20 px gaps. The mobile grids used a 15 px gap and displayed horizontal cards. In the catalog at 390 px the first card measured approximately 350 × 143 px with a 70 × 98 px image. |

| Viewport width | Homepage tracks | Games listing tracks |
| --- | ---: | ---: |
| 1440 px | 5 | 4 |
| 1200 px | 5 | 5 |
| 1024 px | 4 | 4 |
| 930 px | 4 | 3 |
| 768 px | 3 | 4 |
| 600, 390, 320 px | 1 | 1 |

The catalog sample had three tracks at 601 px and a single horizontal track at 600 px. The catalog sidebar affects the space available for cards. Playwright found no document overflow at the widths tested.

### Game Market implementation

- The card accepts the catalog product shape shared by both API endpoints. It renders a platform strip, full product name, uppercase region and the lowest available EUR price. Prices use `Intl.NumberFormat` with `en-IE` and two decimal places. A null price displays “Unavailable.” The cover is decorative alongside the product name. Blank URLs and failed images show a local icon in the same cover area.
- Cards link to `/products/:slug` from the title, cover and surface. The View offers link opens the same detail page. Where card actions are visible, Add to cart looks up the cheapest available offer at click time. The detail page uses `GET /api/products/{slug}` to display the description, platform, region and seller offer prices or stock status. It also handles loading, retry, an empty offer list and a missing product.
- At 1440 px the sampled Eneba Top games card measured 200 × 424 px. Its 198 × 277 px image was cropped to a 217 px window. Titles used 12/18 px at weight 800, the current price used 22/22 px, and the two actions were 35 px tall. The local rail card measured approximately 200 × 422 px with a 198 × 218 px cover window, a 1 px purple border and two 35 px actions. The local card uses Plus Jakarta Sans, a 5:7 image, and a 22 px platform strip. It displays the full product title and the price and availability supplied by the catalog API.
- Frame samples on Eneba’s homepage and games listing showed the information and both actions moving together by 96 px over 300 ms with `ease-in-out`. The image and card box held their positions while the rising information panel masked the cover. The actions were clipped outside the card at rest, even though their computed visibility was visible. A sampled homepage card had moved about 10 px at 66 ms, 39 px at 133 ms and 96 px by 333 ms. On pointer exit it moved the same distances in reverse.
- Game Market uses the same travel, duration and easing for the content panel and platform strip. At 1440 px the local card remained 200 × 421.8 px while its panel moved about 10 px at 62 ms, 39 px at 129 ms and 96 px by 296 ms. The cover image stayed stationary, and the strip tracked the visible cover boundary. On exit the panel had moved back 10 px at 65 ms, 39 px at 132 ms and 96 px by 299 ms. The reveal stays inside the card and reverses smoothly when moving rapidly between adjacent cards. Keyboard focus opens the panel, and reduced-motion mode applies the state immediately. The compact card keeps its 70 × 98 px portrait cover and full-card link. Touch layouts using desktop card geometry show both actions without a hover requirement.
- A shared CSS grid uses 185 px minimum tracks and 20 px gaps from 601 px up. Below 601 px it uses a single horizontal column with 15 px gaps and a 90 px cover, wider than the sampled Eneba mobile cover. The catalog grid uses the same content width as the homepage sections.
- Playwright compared 12 rendered cards against the live API, including one unavailable product. Controlled responses verified successful cover rendering, blank and broken image fallback, EUR cents and thousands grouping, and the catalog loading, error, keyboard retry and empty states. The seeded image URLs have no matching assets in the current frontend, so local demo cards show the fallback.

## Homepage layout

Guest inspection on 2026-12-10 focused on campaign placement, section hierarchy and spacing. Campaigns, recommendations and their positions depend on the session. Measurements below describe the sampled layout. [Eneba homepage](https://www.eneba.com/)

| Area | Measured reference |
| --- | --- |
| Desktop campaign | At 1440 × 900 in Chrome DevTools, the campaign track sat directly below the header at y = 147. The clipped track covered all 1425 usable pixels, with a centered 1200 px wrapper and approximately 285 px of campaign height. Inactive campaigns used narrow, labeled buttons. |
| Desktop content | Recommendation and product sections shared the 1200 px alignment, starting at x = 113 in Chrome DevTools. A sampled heading box was 38 px high and its header row was 78 px high. Sampled “Show all” links were centered below their sections and measured 194 × 35 px. |
| Compact content | Playwright measured four equal 97.5 × 195 px portrait campaign links in one row at 390 px. Tapping the giveaway opened its destination directly. At that width, Top games showed 10 of its 15 cards, while the eGift Cards section still exposed all 15 in a horizontal rail. Product section headings were about 25 px high within a 350 px content column. |

### Layout follow-up

| Area | Observed on Eneba |
| --- | --- |
| Campaign selectors | At 1440 px the selected campaign link measured 1008 px wide. Clicking another campaign’s selector swapped the active link in place. A sampled inactive selector gained a 25% black overlay on hover. The active banner link kept its appearance. |
| Shortcuts | The row below the campaign had previous and next controls. Steam, PSN, Xbox and Nintendo shortcuts measured 100 × 60 px at 390 px. |
| Section surfaces | Top games, Best selling gift cards and Categories used full-width overlays with 30% black. Top games had 40 px top padding. The centered “Show all” link led to the games catalog. |
| Grid and rail | Recommendations used a fixed five-column grid at 1440 px. Top games had 15 tracks of 200 px with 20 px gaps in a 1200 px scroll viewport, exposing five full cards and 100 px of the sixth. In the sampled desktop session, 49 × 55 px edge arrows appeared on hover. The desktop horizontal wheel moved the rail. At 390 px, Top games rendered a 350 px vertical list with horizontal cards and no horizontal scrolling. |
| Card actions | The sampled desktop card retained its 35 px cart and offer controls, promotional details and height on hover. At 390 px the purchase buttons were hidden and the product link covered almost the full card. |

Game Market renders campaign titles, platform shortcuts, product blocks and optional section destinations in API order. The clickable campaign banner spans the available viewport width directly below navigation. At 768 px and up the selectors overlay its right side and share up to 36% of the banner width, capped at 520 px. Below 768 px multiple campaigns appear as equal-width portrait links in one row. The compact tiles show the campaign title and link directly to the destination. Seeded campaign URLs use the gradient fallback while artwork is absent.

Inactive desktop campaign panels use a 12% black inset shade on hover. The active banner and selected selector keep their appearance on hover. The search submit button, campaign link and campaign selector buttons use a white 2 px inset outline.

The campaign and shortcut headings remain available to assistive technology. The centered shortcut strip uses borderless links with white Lucide icons above their labels at every size. Icons measure 32 px at 768 px and up and 26 px below that width. The strip has 16 px above it and 8 px below. Shared product cards use a lighter border and surface on fine-pointer hover. The transition respects reduced-motion preferences.

The first visible product section shares the shortcut strip's purple canvas. The API applies the sampled 30% black overlay to every second nonempty product section and provides the ordered items, limits and optional catalog link. Every product section uses the same adaptive row. At 931 px and up, five cards fill the content width with 20 px gaps. Shorter rows use the same card width and align left. Rows with six or more products show five full cards and half of the sixth. At 768–930 px a scrolling row shows three cards and part of a fourth. Below 768 px product lists show up to ten cards in the shared grid, including horizontal single-column cards at 600 px and below. The API still supplies its full ordered lists.

The sampled Eneba rail used square, borderless 49 × 55 px edge buttons with black chevrons measuring 9 × 15 px. Enabled buttons used white at 70% opacity, disabled buttons used white at 40%, and an enabled button became solid white on hover. The arrows disappeared when the pointer left after a click. Chrome reported a 5 px white scrollbar thumb.

Game Market uses the same button dimensions and colors with black Lucide chevrons. On fine-pointer layouts, the arrows and white scrollbar thumb appear during hover or keyboard-visible focus. A mouse click can retain button focus while both controls disappear on pointer exit. Chromium uses a 5 px draggable thumb without native end buttons, with the same space reserved when hidden. On touch layouts that scroll, both controls remain available. The optional centered catalog link has a 1 px white border and a transparent fill.

Playwright checked rows of 1, 2, 4, 5, 6, 10 and 15 products across nine viewport widths from 320 to 1440 px. At 1440 px, non-scrolling rows used 224 px cards, with five spanning the full 1200 px content width. Scrolling rows used 200 px cards and showed 100 px of the sixth. A 15-item response showed ten cards below 768 px and all 15 from 768 px up. At 390 px, all four local campaigns measured 97.5 × 195 px and tapping the PlayStation tile opened its catalog destination. Desktop keyboard selection and rail scrolling also passed.

### Container and section spacing

The sampled Eneba Top games content used 20 px side gutters down to 320 px. At 1440 px in Chrome DevTools, the heading and rail started at x = 112.5 px and spanned 1200 px. The gap below the heading was 30 px on desktop, 20 px at 600 px and 10 px at 390 px. The 194 × 35 px “Show all” link sat 30 px below the rail, and its bottom margin was 40 px. Eneba’s previously sampled compact search used a separate 10 px inset. [Eneba homepage](https://www.eneba.com/)

The Game Market header, navigation, homepage content and catalog reuse the same 20 px gutter and 1200 px maximum content width. The banner and section surfaces extend across the available viewport. Product sections have 40 px block padding, a fluid 10–30 px heading gap and 30 px before the centered 194 × 35 px view-all link. Playwright verified alignment and full-width surfaces across 12 widths from 320 to 1920 px, and the opened compact search fit its 280 px content area at 320 px.

## Catalog and search

Desktop guest inspection on 2026-12-10 used Chrome DevTools MCP at 1440 × 900. The 38 px heading began at x = 113, y = 201. The filters occupied a 220 px sidebar starting at y = 269. Its price section had a collapsible header and two 77 × 40 px inputs. Platform and region sections had searchable options. A selected region appeared as a chip above the listing, and the 263 × 40 px popularity sort sat at the listing's upper right. Pagination included numbered links and a Next page control. Playwright found a 34 × 35 px Next page control and no horizontal document overflow at 390 px. The mobile filter interaction was outside this sample. [Eneba games listing](https://www.eneba.com/store/games)

Game Market intentionally uses a compact filter form above the product grid. Platform and region use native selects, and price bounds use decimal inputs in EUR. The form shares the grid's 20 px gutters and 1200 px maximum width. At 1440 px, Chrome DevTools measured a 1200 × 93 px form with 44 px inputs. The form uses two columns below 600 px, three from 600 to 930 px, and one row from 931 px. The results count sits above the shared grid, with Previous and Next links and the current page below it.

Search, catalog inputs, and native selects share a single 1 px border during keyboard focus. Focus tints the field and brightens its border to white. Invalid fields keep their pink border and adjacent error message while the tint shows focus. In forced-colors mode the existing border uses the system highlight color for focus, and the inline error remains visible.

Platform, region, and sort changes apply immediately. Price edits apply after 300 ms of inactivity once both bounds are valid. A change to an applied filter or sort returns to the first page. Clear filters keeps the search query. The header starts a new catalog search, and compact search closes and returns focus to its trigger on the catalog page. Pagination moves focus to the result count. The URL contains applied values and the page, with prices stored as integer cents. The API supplies result counts and handles partial and typo matching, explicit sorting, and page size. The frontend keeps the previous grid visible during refresh and distinguishes an empty result from a failed request or a page beyond the available results. [Marketplace API](api.md)

Before the search and pagination refinements, Playwright verified the local catalog at 320, 390, 599, 600, 601, 930, 931 and 1440 px without horizontal document overflow. Live checks covered combined filters, price order, partial search, typo matching, reload, browser Back, keyboard focus and recovery from invalid URLs. A controlled HTTP 503 verified retained results during refresh, preserved filters and keyboard retry.

### Live search and numbered pagination

- The Game Market search popup follows the previously sampled desktop combobox and compact search patterns. It uses a raised purple panel aligned with the search field and offers product previews and a single View all results action. Previews show the cover, title, platform, region and lowest available price. Query predictions are outside this implementation. Escape dismisses the suggestions while preserving the query. A second Escape closes compact search and returns focus to its trigger. [Eneba homepage](https://www.eneba.com/)
- Suggestions start at two trimmed characters, after 250 ms of inactivity. The search cancels obsolete reads and requests at most five products in catalog relevance order. Arrow keys move through the popup while input focus stays in the combobox. Enter opens the active option or submits the query to the catalog when no option is active. View all results stays available while suggestions load and when the preview request returns an empty result or fails. [Marketplace API](api.md)
- Numbered pagination shows the current page with a white border and raised fill, uses chevrons for adjacent pages, and uses ellipses for skipped ranges. The page links preserve the query, filters, sort and an explicit page-size override. The backend defaults to 20 items. The seeded 44-product catalog now spans three pages. [Eneba games listing](https://www.eneba.com/store/games)
- Chrome DevTools measured the local desktop layout at 1440 × 900. With “Hades” entered, the 550 × 302 px popup started directly below the 550 × 57 px field, over the navigation. The first preview was 64 px tall with a 36 × 48 px cover. The current-page indicator measured 44 × 44 px.
- Playwright verified debounce, in-flight cancellation, empty and HTTP 503 feedback, keyboard selection, compact Escape focus return, direct product links, View all results and Enter submission. Numbered links preserved sorting and restored pages through reload and Back. Checks at 931, 930, 390 and 320 px covered product selection, ellipsis pagination and horizontal overflow.

## Product details

Guest inspection on 2026-12-10 in Chrome DevTools MCP measured the Hollow Knight page at 1440 × 900. A 224 × 314 px portrait cover sat beside a 26 px, weight-700 title and a two-column group of region, platform and digital key indicators. The featured offer sat in a separate right-hand column with a 243 × 35 px yellow purchase button. Recommended and other seller offers followed the hero. An activation guide appeared alongside the description in the Product Details section. At 929 px the sampled purchase panel moved above the product indicators and its primary button spanned 767 px. The reference offer selection and purchase flow were outside this inspection. [Eneba Hollow Knight product page](https://www.eneba.com/steam-hollow-knight-steam-key-global)

Game Market keeps the 1200 px storefront content width with 20 px gutters. The title, 5:7 cover and product facts stack below 600 px. From 600 px the cover sits beside the title, facts and featured offer. At 931 px the featured offer moves into its own column and the title grows from 24 to 32 px. Seller rows keep the seller and price side by side, with the 44 px purchase button moving beneath them below 600 px. Description and optional activation instructions are visible in a shared panel beneath the seller comparison.

The featured price and seller come from the first priced, in-stock offer in the API's price-ordered list. The seller comparison uses that same list and shows text availability for every active offer. Out-of-stock rows show seller and status. An empty list has its own message. The featured and seller buttons add their displayed offer to the shared cart. The page uses the shared artwork fallback when an image fails to load and shows an activation shortcut and instructions only when supplied. Country-level eligibility, ratings, discounts, cashback, refunds and system requirements are outside the current product contract. [Marketplace API](api.md)

Chrome DevTools measured a 1200 px hero, 224 × 314 px cover frame and 324 px purchase panel on the local Forza Horizon 5 page at 1440 × 900. Playwright verified the layout transitions at 599/600 and 930/931 px with no horizontal overflow across eight widths from 320 to 1440 px. Live Celeste data verified price, seller and stock rendering, disabled buttons, the shared artwork fallback and the absent activation guide. Browser-controlled responses verified loading, HTTP 503 and keyboard retry, empty and all-out-of-stock lists, a loaded cover, and keyboard navigation to activation instructions. The sampled local demo image paths have no corresponding artwork files.

## Cart and purchase actions

Chrome DevTools MCP opened Eneba’s guest cart through the homepage cart control on 2026-12-10. The control opens `/checkout`, and the direct `/cart` URL returned 404. At 1440 × 900 the empty state was centered around x = 712, with a 24 px, weight-700 heading at y = 194 and a 161 × 35 px yellow homepage link. The sampled body background was `#4618AC`, and the action fill was `#FAD318`. The header presented Cart, Payment and Get your product steps. The empty state also stayed centered at 929 × 861. The populated reference cart was outside this guest inspection. [Eneba guest cart](https://www.eneba.com/checkout)

Game Market uses a centered empty state with a catalog action. The populated cart shows artwork, platform and region details, seller, unit price, quantity and line total. The order summary stacks below the lines through 930 px and sits alongside them from 931 px. Quantity and removal controls use 44 px hit areas. Card actions retain their existing visibility at compact widths, where shoppers can open product details to add an offer. The cart summary offers a return to the catalog.

Card additions fetch the existing price-ordered product details on demand. Product detail buttons already have the displayed offer ID. Both paths validate the proposed cart against settings and the public preview. Only offer IDs and quantities persist. The cart previews on entry, edits and retry. It lets guests remove unavailable offers, decrease quantities when stock falls and acknowledge price changes observed during the current visit. A reload establishes a new price baseline. [Marketplace API](api.md)

Live local checks from the first cart milestone covered card and specific-seller additions, repeated additions, persistence, the header count, keyboard quantity changes and removal, and API totals. Browser-controlled checks covered touch additions, order and quantity limits, HTTP 503 retry, HTTP 422 settings refresh, invalid storage, stock loss, unavailable offers and price acknowledgment.

### Mini-cart, confirmation and populated layout

Chrome DevTools inspected Eneba with one Hollow Knight offer in a guest cart. At 1440 × 900 the cart button opened a 360 px dropdown on click. It used a raised purple background (`#5825CC`), a compact cover and seller row, quantity and removal controls, a total above the actions, and a 320 × 35 px yellow View cart link. Adding the offer opened a centered 500 × 300 px confirmation at scroll position zero, over a 55% black overlay. Its Continue shopping action was yellow, with a transparent View cart action beside it. [Eneba Hollow Knight product page](https://www.eneba.com/steam-hollow-knight-steam-key-global)

The populated Eneba cart at 1440 × 900 had a 635 px raised item panel, a 355 px summary column and a 20 px gap. The line used a darker inset surface, with seller above product name and quantity and price grouped below the title. The summary emphasized the total at 30 px. The panels stacked when Chrome DevTools reported a 500 px viewport. Eneba’s payment, fees, cashback and promotions were outside the local implementation. [Eneba guest cart](https://www.eneba.com/checkout)

Game Market places the cart count on a disclosure button. The dropdown uses the shared raised panel color and shows current unit and line prices, quantities, removals and a total. A scrollable list keeps View cart visible for larger carts. Quantity editing and price acknowledgment are available on the full cart. The confirmation scrolls the storefront to the top, uses the native modal dialog for keyboard focus, and keeps Continue shopping on the originating page. The full cart uses a 1010 px maximum width with compact inset rows, a 20 px desktop gap and a 30 px summary total. Chrome DevTools measured the local columns at 637 and 354 px, the dropdown at 360 px, and the cover at 72 × 101 px at 1440 × 900.

Playwright checked the cart and dropdown at 320, 390, 599, 600, 930, 931 and 1440 px without horizontal overflow. Keyboard checks covered opening the dropdown, Escape, modal action order and focus restoration. Touch checks covered opening and dismissing both overlays, changing quantities, removing the last line and retrying an HTTP 503 preview. A 20-line cart at 320 × 480 kept View cart visible while its list scrolled.

## Authentication

On 2026-12-10, the public desktop header exposed Log in and Register links to dedicated pages on Eneba’s account domain. Chrome DevTools at 1440 × 900 measured a 760 px welcome column and a 300 px form column on both pages. The form heading used 21 px type at weight 800. The email input was 300 × 56 px with a dark purple fill (`#3D1596`), and the yellow primary action was 300 × 36 px (`#FAD318`). Sign-in varied by locale and offered a magic link. The sampled English registration used an emailed code. Signed-in account controls were outside the guest inspection. [Eneba storefront](https://www.eneba.com/) · [Sign-in](https://my.eneba.com/login) · [Registration](https://my.eneba.com/registration)

At 390 px, the storefront’s Log in icon opened a flyout with 200 px-wide Log in and Register links. Escape dismissal was inconclusive in the immediate post-keypress sample. On the account pages, Playwright measured 340 px email fields at 390 px and 270 px fields at 320 px. Both pages hid the welcome heading at those widths and fit without horizontal overflow. The forms linked to each other, and entering malformed email at 390 px set native email invalidity. The reference checks stopped before submitting a form.

Game Market uses dedicated React pages so direct links, browser history and password managers work with the existing storefront shell. A centered form panel replaces the reference welcome column and fits narrow layouts without an authentication-specific breakpoint. Chrome DevTools measured the local registration panel at 440 px wide at 1440 × 900, with a 30 px heading, 376 × 48 px fields and a 376 × 44 px primary action. Fields use the shared single-border focus treatment and associate validation messages with the relevant inputs. The account button opens a disclosure with the customer’s name and sign-out, with keyboard dismissal and focus return.

The forms call the same-origin Sanctum session endpoints through the shared request client and retry once after a CSRF mismatch. The session provider restores the account on startup and rechecks on window focus or a protected API rejection. The return destination preserves the storefront path, query and fragment, with a homepage fallback for unsafe values. The shared cart and settings providers stay mounted across account changes. [Marketplace API](api.md)

Playwright checked both local forms at 320, 390, 930, 931 and 1440 px without horizontal overflow. Live local checks covered invalid credentials, registration, login, logout, session restoration on reload, expiration on focus after cookie removal, cart persistence and settings reuse. A browser-controlled 419 verified a CSRF refresh before a successful live logout retry. A browser-only protected route verified session failure and retry, guest redirection, return after login and expiration following an API 401. A delayed 503 verified pending feedback and input preservation. Seven unsafe return destinations fell back to the homepage.

## Checkout and digital key delivery

On 2026-12-10, the public guest product flow exposed the Cart, Payment and Get your product steps. Chrome DevTools measured an 80 px tall card payment row with a translucent black fill and a 322 × 35 px yellow Continue control at a 929 px viewport. Playwright measured that action at 350 × 35 px in a 390 px viewport and 385 × 35 px at 1440 px. At 768 px the action sat below the payment options and stretched to 668 px. The sampled payment page had no horizontal overflow at 390, 768 and 1440 px. Continue was disabled in the inspected guest session. The reference flow was inspected through the public payment page, before any payment submission. The delivery page was unverified. [Eneba payment page](https://www.eneba.com/checkout/payment) · [Eneba Hollow Knight product page](https://www.eneba.com/steam-hollow-knight-steam-key-global)

Game Market reuses the raised panels, inset rows, yellow primary action and 20 px gap from the cart. The shared checkout layout stacks through 930 px and splits into payment and summary columns at 931 px. At 1440 px Playwright measured the columns at approximately 637 and 354 px. Payment is simulated through one confirmation button. Cart, checkout and confirmation share a wrapping step strip with a yellow current marker, green completion checks and an accessible current-step label. Checkout and confirmation reuse 44 px portrait covers with the platform and region labels. Checkout shows quantities, unit prices and API-provided line totals when available. Confirmation shows the order date in the browser locale and a green success icon. Each key has a copy button that shows a green check and Copied! for two seconds, with a per-key live announcement and a manual copy fallback.

The checkout page refreshes its cart preview before confirmation and after definitive rejections. An account-scoped attempt in session storage preserves the submitted items and UUID for retries in the same tab, including after reload. A saved attempt must match the generated UUID format and the original checkout payload shape within the technical limits. An unreadable or invalid record stays in session storage and pauses checkout for that account in the tab. Order confirmation fetches the order on entry and refresh, with delivered keys held in page memory.

Leaving checkout cancels the browser request. If the purchase already reached the server, returning to checkout offers the saved attempt for replay. An empty cart also links back to a recoverable attempt. The cart holds only per-account cleanup quantities and their attempt identifier. Decreases and removals consume original units first, and later additions do not increase cleanup quantities. A successful response removes the matching cleanup record and subtracts its remaining units in one cart write, so replays and purchases by other accounts cannot reuse that record. Older attempts without a cleanup record can still recover their order and leave the cart for manual review.

Recovery is scoped to the original browser tab. Separate tabs do not coordinate cart writes or pending checkouts. Closing the original tab can lose its saved attempt. A later fresh attempt for the same account replaces unused cleanup metadata.

## Order history and historical details

Game Market uses the shared cart-width container, raised panel, inset rows, and secondary buttons. Each row groups the order number, purchase date in the browser locale, purchased item count, historical total with the locale-appropriate currency symbol, and a View order link. The groups wrap as space narrows. Chrome DevTools measured an 849 × 80 px row and a 44 px action at a 929 px viewport with a controlled response. The computed row surface was black at 25% opacity, with Plus Jakarta Sans typography. The design uses the existing storefront conventions.

The account disclosure and purchase confirmation both link to protected `/orders`. The list reads the API's paginated summaries and leaves product names and keys to the shared protected detail page. Previous and Next preserve an explicit URL page size. Without an override, the order API supplies its configured default. The API validates the page size and page limits, and the UI caps navigation using the shared order history settings. Invalid pagination and pages beyond the results offer a return to the first page. There are dedicated loading, empty, and retry states. [Marketplace API](api.md)

Opening an existing order uses the same detail view and copy controls as checkout. The checkout handoff carries the purchasing account ID in router state to enable the success heading and progress steps. The list and detail format the amounts from each order response, including the per-key historical price directly below the platform and region in details. Historical details link back to order history. Both reads bypass the browser cache, cancel on removal, and hold responses in account-scoped component memory. Logout and session rejection remove the protected views. [Marketplace API](api.md)

Playwright checked the live local flow with two buyers and two simulated purchases. It verified both entry points, URL pagination and Back, owner-only detail access, logout, and expiry via a protected API 401. The list had no horizontal overflow at 320, 390, 768, 931, and 1440 px. Controlled responses covered a delayed load, HTTP 503 retry, HTTP 422 and out-of-range recovery, USD totals and unit prices, and a touch detail link with no overflow at 320 px.

The final review also verified pagination after refresh, the historical date and price against the live response, and the copied key against the browser clipboard. Chrome DevTools measured the historical unit price directly below the platform and region on the same left edge at 929 px. A controlled GBP response displayed £15.99 in the list and details, and Playwright verified the return link by touch at 320 px.
