# Marketplace API

Use relative URLs through the frontend origin. Send `Accept: application/json` and use `Content-Type: application/json` for JSON bodies. Amounts are integer EUR minor units (499 is EUR 4.99). IDs and quantities in cart requests are JSON integers. Resource responses use `{ "data": ... }` except the account objects listed below. Catalog and order lists add Laravel pagination `links` and `meta`; use `meta.current_page` and `meta.last_page` with relative requests.

## Account and session

Fetch `GET /sanctum/csrf-cookie` (204) before registration, login, logout, or checkout if you have no CSRF cookie yet. Keep cookies with same-origin Fetch credentials and copy the URL-decoded `XSRF-TOKEN` cookie into `X-XSRF-TOKEN` on those writes. Read the current cookie before sending each write. React owns GET and HEAD for `/login` and `/register`.

| Request | Input and success |
| --- | --- |
| `POST /register` | `name`, `email`, `password`, `password_confirmation`. Signs in and returns 201 with `{id, name, email}`. Use the settings minimum and a 72-byte UTF-8 password maximum. |
| `POST /login` | `email`, `password`. Returns 204. Invalid credentials return 422 with `invalid_credentials`. |
| `POST /logout` | Requires a session. Returns 204. |
| `GET /api/user` | Returns 200 with `{id, name, email}` or 401 for a guest. |

Email is trimmed and lowercased. Register and login return 409 `already_signed_in` to an authenticated customer. Account, checkout, and order responses use `Cache-Control: private, no-store`.

## Settings and catalog

| Request | Input and success |
| --- | --- |
| `GET /api/settings` | `data.cart` has `max_offers` and `max_keys_per_offer`. `data.checkout` has `max_total_minor` and `currency_code`. `data.catalog` and `data.order_history` have `default_per_page`, `max_per_page`, and `max_page`. Catalog also has `max_search_length`. `data.registration` has `min_password_length`. Cache settings in memory and refresh if validation suggests they changed. |
| `GET /api/homepage` | Ordered array of nonempty blocks with `id`, `type`, `title`, and `items`. Render each block in response order. See the block contract below. |
| `GET /api/products` | Paginated catalog products. Optional query parameters are `q`, `platform`, `region`, `min_price_minor`, `max_price_minor`, `sort`, `page`, and `per_page`. Sort accepts `name`, `price_asc`, and `price_desc`. An explicit sort takes precedence over search relevance. |
| `GET /api/products/{slug}` | Catalog product fields plus `description`, nullable `activation_instructions`, and `offers`. Each active offer has `id`, `seller: {id, name}`, nullable `price_minor`, `currency_code`, and `in_stock`. In-stock offers appear first by ascending price. Returns 404 for an unknown slug. |

Catalog products have `id`, `slug`, `name`, `platform`, `region`, `image_url`, nullable `lowest_price_minor`, and `currency_code`. Platforms are `steam`, `xbox`, `playstation`, and `nintendo_switch`. Regions are `global` and `europe`. A null lowest price means there is no active, in-stock offer.

| Homepage block type | Contract |
| --- | --- |
| `banner_list` (`banners`) | Database banners ordered by position. Items have `id`, `title`, nullable `subtitle`, `image_url`, and `target_url`. |
| `shortcut_list` (`platforms`) | One link per supported platform present in the product catalog, in configured order. Items have `id`, `label`, and `target_url`. |
| `product_list` (`best_sellers`, `under_10_euros`) | Items use catalog products. The API assigns `surface: "muted"` to every second nonempty product block. Optional `view_all` contains `label` and `target_url`. Best sellers are capped at 15 and deals at 5 by default. The frontend adapts each row to its available width. |

## Cart and checkout

**`POST /api/cart/preview`** is public. Send `{"items":[{"offer_id":12,"quantity":1}]}` with distinct offer IDs and the limits from settings. The response includes `currency_code`, `can_checkout`, `checkout_blocked_reason`, `max_total_minor`, nullable `total_minor`, and `items`. Each item has `offer_id`, `quantity`, nullable `product` and `seller: {name}`, nullable `unit_price_minor` and `line_total_minor`, `available_quantity`, and a `status` of `available`, `unavailable`, or `insufficient_stock`. The blocked reason is null, `cart_changed`, or `total_limit_exceeded`. A preview does not reserve stock.

**`POST /api/checkout`** requires a session and an `Idempotency-Key` UUID header. Submit the confirmed items with their prices, for example `{"items":[{"offer_id":12,"quantity":1,"expected_unit_price_minor":499}]}`. The server calculates the total. A new purchase returns 201; an exact replay by the same buyer returns 200 with the same order. Reordering the submitted items is allowed.

- After a timeout, network failure, or another ambiguous outcome, retry the same UUID and payload under the same account. Treat both success codes as completed purchases and remove the purchased quantities from the cart.
- A 409 `cart_changed` includes `items` with `offer_id` and `reason`. For `price_changed`, it includes `current_unit_price_minor`; for `insufficient_stock`, it includes `available_quantity`. `unavailable` means the offer is missing or inactive. Refresh the preview and obtain confirmation before generating a new UUID.
- A 409 `total_limit_exceeded` requires adjusting the cart. A 409 `idempotency_key_reused` means the UUID already belongs to a different payload for that buyer. Check order history before attempting a new purchase.

## Orders

Both reads require a session. `GET /api/orders` returns the buyer's paginated orders, newest first. It accepts `page` and `per_page` within `settings.order_history`. Each summary has `id`, ISO 8601 `created_at`, `currency_code`, `total_minor`, and `items_count`.

`GET /api/orders/{id}` returns the same detail shape as checkout. It includes `id`, `created_at`, `currency_code`, `total_minor`, and `items`. Each item represents one purchased key and has `offer_id`, historical `unit_price_minor`, `code`, and `product`. The compact product used here and in cart preview has `id`, `slug`, `name`, `image_url`, `platform`, and `region`. Missing orders and orders owned by another user both return 404. Keep delivered codes out of browser storage.

## Error responses

Use status, `code`, and structured fields for recovery. Use `message` for display. Validation failures also include `errors`, a map from field names such as `items.0.quantity` to message arrays.

| Status | Common code |
| --- | --- |
| 401 | `unauthenticated` |
| 403 | `forbidden` |
| 404 | `not_found` |
| 409 | Account or checkout conflict listed above |
| 419 | `csrf_token_mismatch`; refresh the CSRF cookie |
| 422 | `validation_failed` or `invalid_credentials` |
| 429 | `rate_limited`; honor `Retry-After` when present |
| 5xx | `server_error` |
