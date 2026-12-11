# Eneba Intern Assignment 2027 — Agent Instructions

## Goal and scope

Deliver a maintainable, publicly deployed digital marketplace within seven days. The assignment evaluates functionality, technical judgment, effective AI use, and the candidate's understanding of the code. Prefer a complete purchase journey over additional features. The assignment requires React, PHP or Go, REST or GraphQL, a database, a GitHub repository link, a public deployment URL, and complete AI conversation history.

Implement a dynamic backend-driven homepage, searchable and filterable catalog, product details with multiple seller offers, guest cart, customer registration/login/logout, simulated checkout with digital key delivery, and protected order history. Follow Eneba-inspired styling and provide usable responsive layouts, loading, empty and error states.

Out of scope: seller/admin dashboards, real payments, refunds, inventory reservations, multiple active currencies, external search services, microservices, and unnecessary infrastructure.

## Agreed technical decisions

- Single Git repository with `backend/` and `frontend/` directories; conventional Laravel application with clear business boundaries (lightweight modular monolith).
- The backend uses PHP 8.4.28, Composer 2.9.2, Laravel 13.46.0, Sanctum 4.5.0, and Eloquent. The frontend scaffold uses React 19.3.1, TypeScript 7.0.2, and Vite 8.4.1. Tailwind CSS and React Router are planned. Use native Fetch, local state, and React Context where sufficient. The lockfiles record exact package versions.
- The REST API returns JSON. The backend owns validation and authorization. `CheckoutAction` handles purchase allocation and persistence.
- Local development uses Windows and PhpStorm. Docker Compose runs Laravel, Vite, and PostgreSQL 17 alongside the native workflow. Vite proxies the API and Sanctum through the browser origin. Keep Compose initialization explicit and preserve the native database and environment. Prefer same-origin production deployment for Sanctum. Hosting is pending. Validate public deployment and `pg_trgm` support early.
- Keep `composer test` database-free. Run PostgreSQL integration tests with `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/test-postgres.ps1` from the repository root. The script runs the opt-in `compose.test.yaml` stack in a separate project and tears it down on success or failure. Its runner and disposable PostgreSQL 17 database use an isolated internal network, dedicated credentials, and no published ports. Verify the live database, login, and effective role before migrations and fixture cleanup and on each checkout subprocess connection.

## Database design

- Migrations define eight domain tables: `users`, `products`, `sellers`, `offers`, `digital_keys`, `orders`, `order_items`, and `homepage_sections`. They enforce BIGINT IDs, restrictive purchase relationships, and uniqueness for normalized email, product slug, seller name, each product/seller offer, and digital key code.
- Products represent a platform and region combination. Supported platforms are Steam, Xbox, PlayStation, and Nintendo Switch. Supported regions are Global and Europe. Sellers are seeded entities. Offer activity controls whether an offer can be purchased.
- Money uses positive BIGINT minor units and EUR. Orders store the total and order items store the historical unit price. Each order item points to one fictional digital key, and availability is derived from keys without an order item.
- The homepage combines database banners with best sellers and games under €10. Catalog pricing uses the lowest active, in-stock offer. Catalog search uses escaped `ILIKE` and adds GIN-backed `pg_trgm` typo matching from three characters. Explicit sort takes precedence over relevance, and product ID breaks ties.

## Checkout invariants

- Authenticate and validate the UUID and item structure before lookup, including ceilings of 100 distinct offers and 50 keys per offer. The default business limits are 20 offers, 10 keys per offer, and €1,000 per order. Startup validates configurable cart limits against the technical ceilings. Current business limits apply to new orders.
- In one PostgreSQL `READ COMMITTED` transaction, lock the buyer's user row with `FOR UPDATE` before looking up the order by `(user_id, idempotency_key)`. This serializes checkout attempts for the same buyer, including carts with disjoint offers. Compare offer IDs, quantities, and expected unit prices against stored order items and their keys, independent of payload order. An exact replay returns the original order even after business limits change. A changed payload returns `409 idempotency_key_reused`.
- For a new purchase, lock all requested offer rows with `FOR UPDATE` in ascending ID order, then evaluate the locked offers' prices and query available keys in fresh statements. All inventory allocation follows this lock order. Calculate the total on the server and write the completed order and its allocations atomically. Reject price or stock changes for reconfirmation and roll back on failure.
- The unique constraint on `order_items.digital_key_id` is the final double-sale safeguard. Return keys only after commit and only to the authenticated order owner.
- Verify checkout against PostgreSQL, including concurrency using independent connections and overlapping transactions, rollback, insufficient stock, price manipulation, duplicate requests and authorization. Add permanent coverage for the highest-risk cases in the opt-in suite.

## Working agreement

1. Work on one explicitly requested, small milestone at a time. Before changing files, inspect the repository and explain the intended changes, assumptions and trade-offs; obtain approval for material deviations or new dependencies. Do not implement later milestones proactively.
2. Follow KISS, YAGNI, SOLID and DRY where appropriate. Prefer readable, conventional code over premature abstractions. Challenge questionable decisions and state uncertainties.
3. Keep code, comments where useful, documentation, tests and commit messages in English. Explain important behavior so the candidate can understand and defend the implementation. Prefer self-explanatory code over comments. Write concise comments only when they explain non-obvious business logic, technical decisions, constraints or edge cases. Comments should explain why, not what. Avoid redundant comments, unnecessary PHPDoc and excessive documentation of simple methods. Keep comments accurate and up to date.
4. Review existing files before modifying them. Preserve unrelated work, avoid destructive commands, and do not overwrite existing configuration or expose secrets. Do not commit .env files, credentials, tokens or real digital keys. Provide safe example configuration with placeholders only.
5. Run relevant checks and tests, report commands and actual results, and distinguish verified behavior from assumptions. Never claim a check passed if it was not run. Do not hide failures.
6. At the end of each milestone, list changed files, explain key decisions and code flow, identify limitations, provide manual verification steps and suggest a meaningful commit message. Stop for candidate review; do not commit, push or proceed without approval.
7. Preserve the full AI conversation history, including prompts, responses, corrections and debugging. Use the verified export workflow; do not fabricate or selectively omit history. Do not claim automatic logging unless actually available and verified. Keep secrets out of prompts and logs. Verify complete submission logs and repository access before submission.
8. Treat deployment as mandatory: validate a minimal public deployment early, verify PostgreSQL extension support and free-tier limitations, and document setup and known limitations. Do not deploy or create external resources without explicit approval.

## Frontend and user experience

- Give page reads distinct loading, empty, error, and success states. Keep existing results visible during refresh when practical. Preserve user input on failure and show pending feedback on the control that submitted the request.
- Use client validation for immediate feedback and server validation as the final authority. Show field errors beside inputs and form-wide errors near submission. Use HTTP status, stable codes, and structured fields to choose recovery actions. Treat message text as display copy.
- React owns the `/login` and `/register` pages. Serve GET and HEAD through the SPA in development and production, and route POST on those paths to Laravel. Continue to route `POST /logout` and Sanctum endpoints to Laravel. Keep browser requests same-origin.
- Use public `GET /api/settings` for customer-facing limits and defaults. Cache settings in memory and refresh when validation indicates they may be stale. The endpoint exposes an explicit allowlist of cart, checkout, catalog, registration, and order history settings. Use `order_history.default_per_page`, `order_history.max_per_page`, and `order_history.max_page` for order history pagination.
- Persist guest cart offer IDs and quantities in local storage and carry the cart through sign-in. Refresh prices and stock through cart preview before confirming checkout. Let shoppers remove unavailable lines, reduce quantities, and explicitly confirm changed prices.
- Generate one UUID per confirmed checkout and capture the exact submitted items and expected prices. Disable duplicate submission while the request is pending. After an ambiguous response, retry the same payload and `Idempotency-Key` under the same account. Session storage can retain a pending attempt across reloads. Treat both `200` and `201` as success and reconcile the purchased items with the local cart. After a definitive cart conflict, refresh and reconfirm with a fresh key. Keep delivered keys out of browser storage.

### Visual reference and responsive design

`docs/frontend-design-reference.md` is the primary reference for frontend visual conventions. It records the approved Stage C findings and proposed conventions for the shared storefront. Consult and reuse its findings before inspecting the reference site again. Expand it as individual pages are analyzed and implemented, recording verified measurements, component specifications, responsive behavior, source URLs, and intentional deviations from Eneba.

Use the self-hosted Plus Jakarta Sans variable font and the shared Tailwind CSS 4 theme. Keep the font asset license alongside the files. Use named `lucide-react` imports for interface icons, with accessible names on icon-only controls. Use React Router in declarative mode and native Fetch through the same-origin API client. Keep shared settings and session state in memory.

- Use the semantic colors, control borders, and focus conventions in `frontend/src/index.css` and Tailwind's existing spacing scale. Keep reusable values and interaction states in that stylesheet.
- Reuse `ui-field` for inputs and native selects, `ui-button` with its existing variants for actions, and `ui-hover` for custom controls that use the standard hover fill. Keep component styles for layout and component-specific visuals.
- Use the shared single-border focus treatment for form fields. Standalone fields use `ui-field`, and composite fields such as search use `ui-field-group` with `ui-field-input`. Keyboard focus changes the existing border and adds a fill tint. Keep invalid borders and inline errors visible, and avoid adding outlines or shadow rings to fields.
- Use the shared focus outline for links and buttons. Use the inset variant where overflow would clip it, or apply the outline token to a visible proxy for a custom control.

Build every page and shared component responsively from the start. Prefer mobile-first CSS and fluid layouts where appropriate. Choose breakpoints from observed layout transitions and use Tailwind defaults only where they fit.

Focus visual discovery on the desktop experience using Chrome DevTools MCP. Use Playwright MCP to verify responsive layouts and interactions across screen sizes chosen for the feature and its layout transitions or edge cases. Check navigation, product grids, filters, forms, purchasing controls, content overflow, and touch-friendly interactions where applicable.

### Browser tooling

Chrome DevTools MCP and Playwright MCP are configured through Codex CLI for local development. Keep both out of application runtime dependencies. Playwright Test may be introduced separately for reproducible automated frontend regression tests, subject to the working agreement for new dependencies.

- Use Chrome DevTools MCP for computed CSS inspection, design token extraction, layout and element measurements, visual comparison, console and network debugging, and performance investigation.
- Use Playwright MCP for browser navigation, interactive behavior analysis, accessibility inspection, keyboard interaction, responsive verification, and customer journey testing. Test transactional flows only against the local app or an authorized test environment.
- Prefer targeted inspections and capture screenshots only when they provide meaningful visual evidence. Reuse documented findings, avoid full page, DOM, or stylesheet dumps and duplicate checks across tools, and stay within the milestone scope.
- Distinguish measured values from estimates and assumptions. Report inaccessible or unverified properties explicitly.
- Launch browser tools only for checks that need them. Reuse the initial Chrome DevTools tab in its isolated browser profile. Open a separate context only when the check requires independent cookies or storage.
- After verification, close any Playwright contexts you created, then call `browser_close`. Close DevTools test pages with `close_page` and use the normal window close action for any remaining Chrome windows whose MCP ownership you have verified. Never close personal browser windows. Leave any window open if its ownership is uncertain.
- Keep credentials, session tokens, and environment secrets out of browser output and artifacts. Respect website access restrictions, avoid private Eneba APIs and copying proprietary implementation code, and do not create real accounts, place orders, or perform transactions on Eneba.

### Frontend milestone workflow

1. Consult the visual design reference when available and the backend API contract in `docs/api.md`.
2. Review the requirements and propose an implementation approach. Follow the working agreement for approvals before proceeding.
3. Implement only the agreed feature.
4. Verify visual appearance with Chrome DevTools MCP and verify functionality and responsive interactions with Playwright MCP where appropriate.
5. Run relevant linting, type checks, builds, and regression tests.
6. Report implementation details, actual verification results, visual discrepancies, and unresolved issues. Support any claim of browser verification or pixel-perfect fidelity with evidence.
7. Stop for review before the next milestone.

Evaluate frontend work for consistency with the approved visual reference, responsive layout, functional correctness, accessibility, loading, empty and error states, maintainability, component reuse where it helps, and compatibility with the existing backend API. Avoid premature abstractions.

## Current milestone

Stage C — Global Visual Discovery is complete and approved. Frontend Foundation is implemented and awaiting candidate review. Page-specific discovery and public deployment remain separate milestones.
