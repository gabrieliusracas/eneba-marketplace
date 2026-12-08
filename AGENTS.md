# Eneba Intern Assignment 2027 — Agent Instructions

## Goal and scope

Deliver a maintainable, publicly deployed digital marketplace within seven days. The assignment evaluates functionality, technical judgment, effective AI use, and the candidate's understanding of the code. Prefer a complete purchase journey over additional features. The assignment requires React, PHP or Go, REST or GraphQL, a database, a GitHub repository link, a public deployment URL, and complete AI conversation history.

Implement a dynamic backend-driven homepage, searchable and filterable catalog, product details with multiple seller offers, guest cart, customer registration/login/logout, simulated checkout with digital key delivery, and protected order history. Follow Eneba-inspired styling and provide usable responsive layouts, loading, empty and error states.

Out of scope: seller/admin dashboards, real payments, refunds, inventory reservations, multiple active currencies, external search services, microservices, and unnecessary infrastructure.

## Agreed technical decisions

- Single Git repository with `backend/` and `frontend/` directories; conventional Laravel application with clear business boundaries (lightweight modular monolith).
- PHP 8.4.28, Composer 2.9.2, Laravel and Eloquent/query builder; React, TypeScript, Vite, Tailwind CSS and React Router. Use native Fetch, local state and React Context where sufficient. Do not introduce extra dependencies without justification.
- REST API with JSON. Keep business decisions and authorization on the backend. Use Laravel validation and conventional framework patterns; extract complex checkout logic into a dedicated action/service, not a generic repository layer.
- PostgreSQL 17 locally. Windows and PhpStorm; no WSL. Docker postponed for local development; deployment-only Docker may be considered separately. Prefer same-origin production deployment for Sanctum session-based SPA authentication. Hosting and exact framework versions are not yet finalized; verify compatibility and deployment early.
- Guest cart in local storage with offer IDs and quantities; backend independently validates prices, inventory and ownership. No cart tables initially.
- Use PHPUnit for database-free unit tests with mocks where appropriate and smoke tests that boot Laravel without database access. Use one local PostgreSQL development database with realistic seed data for manual testing. Reconsider automated database integration tests later if needed.

## Agreed database design (conceptual; implement only when requested)

Eight domain tables, excluding framework infrastructure:

| Table | Proposed fields |
| --- | --- |
| users | id, name, email, password, timestamps |
| products | id, name, slug, description, platform, region, image_url, activation_instructions (optional), timestamps |
| sellers | id, name, timestamps |
| offers | id, product_id, seller_id, price_minor, currency_code, is_active, timestamps |
| digital_keys | id, offer_id, code, created_at |
| orders | id, user_id, total_minor, currency_code, idempotency_key, created_at |
| order_items | id, order_id, digital_key_id, unit_price_minor, created_at |
| homepage_sections | id, type, title, subtitle, image_url, target_url, position, is_active, timestamps |

- Use BIGINT primary keys following Laravel conventions and required foreign keys with restrictive deletion for purchase-domain relationships. Use unique normalized user email, product slug, seller name, offer (product_id, seller_id), digital key code, order item digital_key_id, and order (user_id, idempotency_key).
- Products represent purchasable platform/region combinations; sellers are seeded entities, not user accounts. Platform/region use controlled strings and check constraints; exact allowed values to confirm before migrations. One seller offer per product; active status controls listing availability.
- Money uses BIGINT minor units, not floats. Currency codes are three-letter codes; EUR only initially, with matching application validation and database constraints. Order items inherit order currency. Do not implement conversion or exchange rates; future rates would use exact decimal arithmetic. Positive monetary amounts and nonnegative homepage positions are enforced. Cap quantities/totals to sensible safe ranges before checkout implementation.
- Each digital key belongs to one offer and is fictional/non-redeemable. One order item represents one purchased key. Availability is derived from absence of an order item referencing the key; no redundant stock counter or sold flag. Order items do not duplicate offer_id. Keep key-to-offer and historical purchase relationships stable. Store historical unit prices and order totals; product/seller name snapshots are optional. No pending order/payment tables for immediate simulated checkout.
- Homepage content comes from backend providers/queries: database-configured banners, best sellers based on completed purchases, and featured affordable offers; no hardcoded promotional content or fabricated discounts in frontend. Seed realistic data including valid historical purchases if needed.
- Catalog price is the lowest active, in-stock offer price. Search uses escaped case-insensitive ILIKE for literal substrings plus pg_trgm word similarity for typos, literal matches ranked first. One GIN trigram index on products.name; verify extension support locally and in production and tune threshold against fixtures. Combine search, filters, sorting and pagination in the catalog endpoint. Explicit sort takes precedence over relevance; use stable tie-breakers. Consider short queries separately.
- Initial relationship/query indexes: products(platform, region), offers(product_id, seller_id) unique, offers(seller_id), digital_keys(offer_id), orders(user_id, created_at), order_items(order_id); unique constraints already supply indexes. Avoid speculative or duplicate indexes.

## Checkout invariants

- Authenticate and validate the cart, including positive quantities, valid offers and confirmed prices. Never trust a client total. On price or availability changes, reject with a clear conflict response and allow reconfirmation.
- Use one PostgreSQL transaction at READ COMMITTED. Acquire pessimistic row locks on all relevant offers in ascending ID order; query available keys and current prices after locks are acquired. Every inventory-allocation operation must follow this protocol. Allocate only unpurchased keys, calculate totals on the server, simulate payment and create order/items atomically. Roll back on failure; return keys only after commit.
- Enforce unique order_items.digital_key_id as the final double-sale safeguard. Restrict key access to the owner of the completed order; never expose keys in public API responses.
- Use a per-user checkout idempotency key. A repeat of the same purchase must return the original order; reject reuse with a different payload. Decide canonical request fingerprint storage and concurrent retry handling before implementation (unique constraint alone is not the complete protocol).
- Verify checkout manually against PostgreSQL, including concurrency using independent connections and overlapping transactions, rollback, insufficient stock, price manipulation, duplicate requests and authorization. Revisit automated database integration tests if needed.

## Working agreement

1. Work on one explicitly requested, small milestone at a time. Before changing files, inspect the repository and explain the intended changes, assumptions and trade-offs; obtain approval for material deviations or new dependencies. Do not implement later milestones proactively.
2. Follow KISS, YAGNI, SOLID and DRY where appropriate. Prefer readable, conventional code over premature abstractions. Challenge questionable decisions and state uncertainties.
3. Keep code, comments where useful, documentation, tests and commit messages in English. Explain important behavior so the candidate can understand and defend the implementation. Prefer self-explanatory code over comments. Write concise comments only when they explain non-obvious business logic, technical decisions, constraints or edge cases. Comments should explain why, not what. Avoid redundant comments, unnecessary PHPDoc and excessive documentation of simple methods. Keep comments accurate and up to date.
4. Review existing files before modifying them. Preserve unrelated work, avoid destructive commands, and do not overwrite existing configuration or expose secrets. Do not commit .env files, credentials, tokens or real digital keys. Provide safe example configuration with placeholders only.
5. Run relevant checks and tests, report commands and actual results, and distinguish verified behavior from assumptions. Never claim a check passed if it was not run. Do not hide failures.
6. At the end of each milestone, list changed files, explain key decisions and code flow, identify limitations, provide manual verification steps and suggest a meaningful commit message. Stop for candidate review; do not commit, push or proceed without approval.
7. Preserve the full AI conversation history, including prompts, responses, corrections and debugging. Use the verified export workflow; do not fabricate or selectively omit history. Do not claim automatic logging unless actually available and verified. Keep secrets out of prompts and logs. Verify complete submission logs and repository access before submission.
8. Treat deployment as mandatory: validate a minimal public deployment early, verify PostgreSQL extension support and free-tier limitations, and document setup and known limitations. Do not deploy or create external resources without explicit approval.

## Current milestone

Project initialization only. No marketplace models, migrations beyond framework defaults, seed data, authentication, custom API endpoints, checkout, search, or deployment configuration until separately approved. The initial Codex prompt defines the exact initialization tasks and review checkpoint.
