---
title: Add the /products inventory directory with Redux-URL synced search, filters, edit and delete
project: stockroom
phase: 1 of 3
target: frontend
status: approved
spec_version: 1
owner: areydra
reviewed_by: [frontend-senior]
date: 2026-12-16
repo: /Users/areydra/Projects/Stockroom/Stockroom
---

# Add the /products inventory directory with Redux-URL synced search, filters, edit and delete

## 1. Context and goal

Stockroom does not have an application repository yet. The owner needs the first working slice of a
frontend-only inventory product: a directory at `/products` where an operator can browse 194
DummyJSON products, search by text, filter by category, sort, page through results with 12 cards per
page, switch between a data table and a card grid (a compact list on phones), edit a product, and
delete a product. Search, category, sort and page live in a Redux `filters` slice, are mirrored to URL query
parameters so a refresh or a shared URL restores the exact view, and key the RTK Query API cache
(3-way sync, owner decision C3C). Edits and deletes must feel immediate, and a deliberately simulated network
failure must show that the UI rolls back cleanly and offers a retry. All data comes from the public
DummyJSON API; there is no backend, no authentication, and no persistence of writes beyond the
in-memory RTK Query cache. Phase 1 is a frontend deliverable that must run on Vercel from a public
GitHub repository.

## 2. Scope

### In scope

- Initialize the application repo at `/Users/areydra/Projects/Stockroom/Stockroom`: Next.js 16 App
  Router, React 19, strict TypeScript with no `any`, Tailwind CSS v4 with `@theme` tokens, Redux
  Toolkit + RTK Query, React Hook Form + Yup for the Edit form, Vitest + React Testing Library +
  MSW, Playwright smoke plus axe, ESLint + Prettier, npm lockfile.
- `/` server-redirects to `/products?page=1`; `/products` is the only product page in Phase 1.
- `/products` URL query contract: `search`, `category`, `sort`, `page`; `page` is always present and
  defaults to 1; non-default `search`, `category`, `sort` only; canonical serialization and
  sanitisation as specified in §5; URL mirrors the Redux `filters` slice bidirectionally on
  load/Back/Forward.
- RTK Query reads for products, search, category products and categories; fetch plan matrix from §5
  with the owner-confirmed strict-docs client-side flow for combined cases.
- `PAGE_SIZE = 12`; server pagination for the four server cases; client filtering, sorting and
  pagination for the four combined cases; adaptive pagination window.
- 300 ms debounced search input; dynamic categories from `GET /products/categories`; sort option set
  `Default`, `price_asc`, `price_desc`, `title_asc`, `title_desc`, `rating_desc`.
- Topbar (brand + title + subtitle on wide, title only on tablet and phone; **no New product button**
  in Phase 1), toolbar, table view (`≥768px`), phone list view, card grid (`1/2/3` columns),
  view toggle, searchable category menu, sort menu, phone filter drawer with Apply.
- States: twelve-item loading skeletons on every query change, empty result, list-load error with
  Retry, inline category-load error with Retry, mutation success and error toasts with Retry.
- Optimistic Edit/Product flow using the four-step form drawn in the Feature 1 board (Basic info →
  Pricing & stock → Shipping → Review → Save changes), including RHF + Yup validation, repeatable
  Variations, conditional fragile handling, review cards and Edit links. Create `/products/new`,
  draft save/resume and the "New product" button are out of scope.
- Read-only Product preview dialog opened from the eye action button: same all-field review content
  as Edit/Create without stepper or edit actions; server-origin products fetch fresh
  `GET /products/{id}` on every open while session-local products render from cache (owner 20A).
- Optimistic delete with confirmation dialog; optimistic update; 20% simulated failure on PUT and
  DELETE only; rollback with `patch.undo()`; error toast with Retry; session-local cache semantics.
- Design tokens, layout measurements, typography, spacing, radius, shadows, icons and responsive
  measurements from `Stockroom.figcraft`; thumbnail images from DummyJSON when a non-empty URL is
  present, otherwise the initials tile rule from §8.
- Accessibility rules in §8.7, with the owner-approved contrast exception recorded in §9 and §13.
- Public GitHub repository, production Vercel deployment, setup README.

### Out of scope

- **Feature 2** (`/products/new` create flow, draft autosave/resume, Resume draft dialog, "New
  product" Topbar button, create-mode shared wizard behaviour) — deferred by owner instruction;
  Phase 1 must ship no route or button that points to it.
- **Feature 3** — no requirement or design has been supplied.
- Backend, database, server API routes, authentication, accounts, roles and multi-tenancy — the
  product is frontend-only and DummyJSON is public.
- Server-side sorting for Category+Sort, Search+Sort, Search+Category or their combination — owner
  confirmed the strict-docs client-side flow in §5.
- Durable persistence of edits and deletes across browser refresh — DummyJSON PUT and DELETE
  echo a response but do not persist; owner confirmed session-local cache semantics (§8.2).
- Product detail route, create flow, bulk actions, stock history, reviews display, image gallery,
  category management, CSV import/export, notifications beyond toasts.
- Dark theme, internationalisation, offline/PWA support, list virtualisation.
- Synthetic latency testing, production telemetry, RUM and analytics scripts.
- Any URL parameter other than `search`, `category`, `sort`, `page`; `viewMode` is not in the URL.

### Owner-confirmed decisions applied in this phase

| Decision | Phase 1 behaviour |
|---|---|
| Package shape | One file: `docs/specs/01-inventory-directory-and-real-time-sync.md`; no roadmap file yet; `project: stockroom`, `phase: 1 of 3`. |
| Update surface | Full four-step Edit/Product form (2A); no create flow, no drafts. |
| Redux / RTK Query | Redux Toolkit + RTK Query are approved overrides of the frontend convention; the `filters` slice owns `search`, `category`, `sort`, `page`; the `ui` slice owns `viewMode`; RTK Query cache lives in the same store. All other convention rules apply. |
| 3-way sync | Owner decision C3C: Redux `filters` slice is the source of truth after URL hydration; `use-products-query-params` hydrates it from the URL on load/Back/Forward and mirrors every Redux change to the canonical URL with push for user actions and replace for corrections; `buildQueryPlan` and RTK Query cache args derive from the Redux filters. Hydration is guarded so there is no sync loop. |
| URL canon | `page` always in the URL, starting `/products?page=1`; non-default `search`/`category`/`sort` only; sanitisation via `router.replace`. |
| Sort | Flow-doc values `price_asc`, `price_desc`, `title_asc`, `title_desc`, `rating_desc`; first menu option `Default` removes `sort`; no `newest`. |
| Fetch plan | Strict-docs: client filter/sort/paginate whenever search or category is combined with another dimension; server flow only for default, search-only, category-only and sort-only. |
| Writes | Session-local RTK Query cache mutation; no refetch or invalidation after success; browser refresh restores DummyJSON originals. |
| Simulated failure | 20% on PUT and DELETE only, every attempt including Retry; reads are never simulated. |
| Stock badge | API `availabilityStatus` verbatim for fetched rows; after a stock edit, local mapping `0 → Out of Stock`, `1–12 → Low Stock`, `≥13 → In Stock`; unknown/missing → Neutral `Status unknown`. |
| Images | `product.thumbnail` when non-empty, filling the design box; fallback to initials tile on missing URL or load error. |
| Initials | R7A: first letters of first two words, skipping purely numeric tokens; single word → first two letters. |
| Clear filters | Reset search, category and sort to defaults, page to 1 (`/products?page=1`). |
| View toggle | Default `table` on every breakpoint; Redux only, not persisted. |
| Subtitle | `Product directory`; no result count. |
| Toasts | Error 8 s, success 4 s; delete success copy fixed; update failure copy generic (C2A). |
| Auth | None; single anonymous operator. |
| Colour tokens | Palette names with the exact design hexes; role names appear only in the mapping table. Contrast exception C1B approved for `#8F8F99` text and `#1B7F4B` on `#E3F5EA`. |
| Repo / deploy | Repo root `/Users/areydra/Projects/Stockroom/Stockroom`; Phase 1 includes git init, public GitHub repo and Vercel production deployment. |
| Root route | `/` redirects to `/products?page=1`. |
| Data source | Live DummyJSON is the source of truth; design mock products are illustrative only. |
| Pagination window | Adaptive: first, last, current ±1 with ellipses. |

## 3. Users, roles and permissions

**Actor: Inventory operator (anonymous).** There is one role and no sign-in. The operator may view
`/products`, search, filter by category, sort, change page, switch table/cards, open the category and
sort menus, open the filter drawer on a phone, open Edit/Product, save changes, open a delete
confirmation, confirm a deletion, cancel a dialog, dismiss or retry a failed mutation, and clear
filters. All controls are available to this actor.

**Denied / absent.** No user can create products, create variants on a create route, access
`/products/new`, delete multiple products at once, edit more than one record, or read any other
tenant's data because no such surface exists. There is no server-side authorization enforcement: all
data is public and all writes are local-session cache operations. No hidden control is offered as
security. Deletion is destructive in the current view only; a confirmation dialog is always
required before DELETE is attempted. Switching routes is not protected.

**States that do not exist in Phase 1.** Unauthenticated and unauthorized states do not exist because
there is no authentication or permission model; no guard, redirect or hidden-by-role UI is built.

## 4. Flows

Every flow below is written as numbered steps with its failure branch, followed by a sequence diagram.
The diagrams use these participants: Operator, Browser UI, Redux filters slice (`search`, `category`,
`sort`, `page` - the source of truth after hydration), Next router and URL (a mirror of the Redux
filters), RTK Query cache in Redux (keyed by the Redux filter args), DummyJSON API and Toast
viewport. Percentages below are literal: 20% simulated failure applies to each PUT and DELETE
attempt.

### 4.1 Initial load and URL hydration

1. The operator opens `/`. The server responds with a 307 redirect to `/products?page=1`.
2. Opening `/products` without a query string renders the static Topbar and toolbar immediately
   (`Products`; wide subtitle `Product directory`) and the twelve-item list skeleton while the URL
   is hydrated into Redux. `use-products-query-params` parses the URL and dispatches
   `hydrateFromUrl(parsed)` before setting its `ready` flag; initial filters are
   `{ search: "", category: null, sort: null, page: 1 }`. The directory mounts the category and list
   query hooks only when `ready` is true, so no default-args request runs before hydration. The
   mirror writes `/products?page=1` with `router.replace` (no history entry).
3. The URL parser reads `search`, `category`, `sort`, `page`. Sanitisation runs before hydration:
   - `search` is trimmed; an empty value becomes `""`.
   - `category` must be `all`/absent or a slug returned by `GET /products/categories`; previously
     loaded category slugs are validated immediately, an unknown slug is dropped once the category
     list resolves, and while categories are loading the slug is kept in Redux filters and the URL.
   - `sort` must be one of the five values in §5; any other value becomes `null`.
   - `page` must be a positive integer; non-numeric, zero or negative becomes 1; after a result's
     `total` is known, a page above `max(1, ceil(total / 12))` is corrected in Redux with
     `clampPage` and mirrored with `router.replace`.
   - Any extra query parameter is removed.
   - The canonical string is serialised in the fixed order `search`, `category`, `sort`, `page`;
     `page` is always present. If normalisation changed the URL, the mirror calls `router.replace`
     on the canonical URL. No history entry is created for a correction.
4. Once hydration completes (`ready` true), the categories query and the list query start from
   selector values in Redux (`buildQueryPlan` receives the Redux filters and produces the RTK Query
   args in §5). The list area shows twelve
   skeleton rows or cards; pagination stays mounted with disabled controls during loading. An
   `aria-busy` container with one `sr-only` `Loading products...` status announces the state;
   skeleton elements are hidden from assistive technology.
5. **Positive branch - items returned.** For server cases the API returns `products`, `total`,
   `skip`, `limit`; for client cases the API returns all matching products and the client applies
   its filter/sort/slice step. The Results region renders the table (>=768) or phone list (<768) or
   card grid (according to `viewMode`) with 12 items, the pagination range and adaptive window. The
   category select shows `All categories` or the selected category's display name. If the requested
   page exceeds the total pages, `clampPage` updates Redux, the URL mirror replaces the URL, and the
   query for the clamped page runs; the skeleton stays until that result arrives.
6. **Positive branch - zero items.** The Results region renders the Empty state: title
   `No products match`, body `Try a different search, or clear the filters to see all products.`, and
   primary button `Clear filters`. Pagination stays mounted with disabled controls; its range reads `0-0 of 0`.
7. **Negative branch - list request fails.** The Results region renders the list error panel:
   `Couldn't load products`, body `Check your connection and try again.`, and button `Retry`.
   Redux filters and their URL mirror stay as they are; `Retry` refetches the active query. The empty
   state is never shown while a request is pending.
8. **Negative branch - categories request fails.** Categories and products are independent: the
   product list still loads. The category control shows the inline message `Couldn't load categories`
   with a `Retry` action; if the URL carries a category slug it stays active in Redux filters and is
   displayed as a title-cased slug label until categories resolve; an unknown slug is dropped when
   the category list later resolves with `hydrateFromUrl` and a canonical `router.replace`.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant UI as ProductsDirectory and toolbar · React client
  participant Filters as Filters store · Redux Toolkit filters slice
  participant URL as URL mirror · Next.js App Router router
  participant Cache as Product cache · RTK Query in Redux
  participant API as DummyJSON REST API

  Ops->>UI: Open /products
  UI->>Filters: Load sanitised URL filters via hydrateFromUrl
  alt Canonical URL differs
    UI->>URL: Replace page address with router.replace to /products?page=1
  end
  UI-->>Ops: Render static ProductsTopbar and toolbar with 12-row ProductsListSkeleton
  Filters->>Cache: Build query args with buildQueryPlan(filters) for categories and list
  Cache->>API: GET /products/categories
  alt Categories success
    API-->>Cache: Return 24 categories
    Cache-->>UI: Use cached categories
  else Categories failure
    API--xCache: Network or HTTP error
    UI-->>Ops: Show inline Couldn't load categories with Retry while list keeps working
  end
  Cache->>API: GET list endpoint with query plan args
  Cache-->>Ops: Show twelve skeleton rows or cards while fetching
  alt List success with items
    API-->>Cache: Return products, total, skip, limit
    Cache-->>UI: Use cached list data and render rows
    UI-->>Ops: Show table or cards with range and pagination
    opt Requested page exceeds totalPages
      UI->>Filters: Dispatch clampPage(maxPage)
      Filters->>URL: Replace mirrored page with router.replace
      Filters->>Cache: Re-key query args with clamped page
    end
  else List success with zero items
    API-->>Cache: Return products [] and total 0
    UI-->>Ops: Show ProductsEmptyState with Clear filters and disabled pagination
  else List request fails
    API--xCache: Network or HTTP error
    Cache-->>UI: Return query error state
    UI-->>Ops: Show ProductsErrorState with Retry and unchanged URL mirror
  end
```

### 4.2 Search

1. The search field starts with the Redux `filters.search` value (hydrated from the URL). Typing
   updates a local input draft immediately; Redux filters, the URL mirror and the API are not
   touched until the operator has stopped typing for 300 ms. Each keystroke resets the timer.
2. When the timer fires, the trimmed draft is compared with the current Redux `filters.search`. If
   equal, nothing happens. Otherwise the component dispatches `setSearch(trimmed)`; the reducer
   sets `page = 1`; `use-products-query-params` mirrors the new Redux filters to the canonical URL
   with `router.push(..., { scroll: false })`. `search` is included only when non-empty,
   `category`/`sort` are preserved, and `page=1` is always written. The mirror suppresses
   navigation when the change came from `hydrateFromUrl`.
3. The Redux filter values change and their mirror updates the URL; RTK Query re-keys the list
   query from the new Redux args, marks it fetching, and replaces Results with twelve skeleton rows
   or cards while pagination stays mounted disabled. The toolbar keeps the committed values.
4. Fetch plan applies: search-only and default-sort search use server pagination
   (`/products/search?q=...&limit=12&skip=...`); search with category, sort or both uses
   `/products/search?q=...&limit=0` followed by client category filtering, client sorting and client
   pagination per §5. The Results region renders on success.
5. **Negative branch - zero matches.** The empty state renders with the current search term visible
   in the input; the copy names Clear filters. Pagination stays mounted with disabled controls.
6. **Negative branch - request fails.** The list error panel with `Retry` renders; Redux filters and
   their URL mirror keep the new search and page=1 so Retry refetches the same query. No empty state
   is shown while loading.
7. Clicking the search field's clear glyph immediately clears the local draft, cancels the debounce
   timer, dispatches `setSearch("")` (which sets `page=1`), and the URL mirror pushes the canonical
   URL without `search` and with `page=1` (no 300 ms wait).
8. Browser Back/Forward changes the URL externally; `use-products-query-params` dispatches
   `hydrateFromUrl(sanitisedUrlValues)`, the input syncs from Redux, and the mirror does not write
   the URL in response to hydration. Clear filters is the Redux path: it dispatches `clearFilters()`
   and the mirror pushes `/products?page=1` (§4.8); the resulting URL matches Redux, so no
   hydration dispatch occurs. Neither path loops between Redux filters, the URL mirror, RTK Query
   args and the input.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant Input as SearchField · use-search-input 300 ms debounce
  participant Filters as Filters store · Redux Toolkit filters slice
  participant URL as URL mirror · Next.js App Router router
  participant Cache as Product cache · RTK Query in Redux
  participant API as DummyJSON REST API

  Ops->>Input: Type phone
  Input-->>Ops: Show typed draft text immediately
  loop Each keystroke
    Input->>Input: Reset 300 ms debounce timer
  end
  Input->>Input: Timer fires after 300 ms of inactivity
  alt Trimmed value equals Redux filters.search
    Input->>Input: Send no dispatch, no URL write and no request
  else Trimmed value differs
    Input->>Filters: Dispatch setSearch("phone") and reset page to 1
    Filters->>URL: Push canonical URL with router.push and scroll false
    Filters->>Cache: Build query args via buildQueryPlan(filters)
    Cache-->>Ops: Show twelve skeleton rows or cards
    alt Search only with default sort and no category
      Cache->>API: GET /products/search?q=phone&limit=12&skip=0
    else Search combined with category or sort
      Cache->>API: GET /products/search?q=phone&limit=0
    end
    alt Request succeeds with items
      API-->>Cache: Return products and total
      Cache-->>Ops: Render filtered, sorted and paginated results
    else Request succeeds with zero items
      API-->>Cache: Return products [] and total 0
      Cache-->>Ops: Show ProductsEmptyState with Clear filters and disabled pagination
    else Request fails
      API--xCache: Network or HTTP error
      Cache-->>Ops: Show ProductsErrorState with Retry
    end
  end
  opt Operator clicks Clear search glyph
    Input->>Filters: Dispatch setSearch("") and reset page to 1
    Filters->>URL: Push canonical URL without search via router.push
  end
```

### 4.3 Category filter and phone filter drawer

1. **Desktop/tablet (>=768px).** The Category select displays the current Redux `filters.category`
   and opens a searchable menu (absolute, white surface, radius 16, shadow md, max-height 320px,
   scrollbar when longer). The top search field filters the 24 category names locally. The menu
   starts with `All categories`, then categories sorted by display name. The selected row carries a
   white pill and coral check mark. Keyboard: the trigger exposes the menu; Up/Down move the active
   option, Enter chooses, Escape closes and returns focus to the trigger; typing in the menu filter
   narrows options. If categories are still loading the menu shows loading rows; if the request
   failed it shows the inline error and Retry.
2. Choosing an option:
   - If it equals the current Redux category, the menu closes with no dispatch and no navigation.
   - `All categories` dispatches `setCategory(null)`; another option dispatches
     `setCategory(slug)`. The reducer resets `page = 1` when the category changes; `search` and
     `sort` are preserved. The URL mirror pushes the canonical URL. Redux query args change; the
     skeleton replaces the results and the query plan in §5 runs.
3. **Phone (<768px).** The Filters button opens the Drawer/Filter dialog from the right: fixed
   width 342px, full height, 40% ink scrim, two accordion sections `Category` and `Sort by` expanded
   by default. Each header shows its current value (`All categories` or category name; `Default` or
   the sort label) and a chevron to collapse. The category section contains a search field and a
   list capped at 250px with a scrollbar; the sort section is a static list of six options (Default
   plus five). The selected row sits on a white pill with a coral check. The footer has one primary
   `Apply` button. Changes are local pending state only: no dispatch, no URL write, no API request
   and no list change happens until Apply. Close (X), Escape and a backdrop click discard the
   pending values and restore focus to the Filters button.
4. Pressing `Apply` computes what changed. Category changed -> dispatch `setCategory(slugOrNull)`
   (reducer sets `page=1`); only sort changed -> dispatch `setSort(valueOrNull)` (page kept). If both
   changed, both actions are dispatched in the same handler; the resulting Redux state is mirrored
   once to the canonical URL with `router.push`, preserving `search` and writing an explicit `page`
   (`1` when category changed; the current page when only sort changed), and the drawer closes. If nothing changed, it closes with no dispatch and no navigation.
5. Redux query args re-key and the list shows skeletons. The fetch plan applies:
   category-only uses `/products/category/{slug}?limit=12&skip=...`; category combined with search or
   sort uses `/products/category/{slug}?limit=0` for category+sort or
   `/products/search?q=...&limit=0` for search+category, then client filter/sort/slice. See §5.
6. **Negative branches.** Zero matches shows the empty state; list failure shows the list error panel
   with Retry; categories failure shows inline error with Retry and keeps the category slug usable
   in Redux filters and the URL mirror; an invalid category slug from a shared URL is dropped after
   categories load by dispatching `hydrateFromUrl(sanitised)` with `category: null` and mirroring
   with `router.replace`. None of these branches shows the empty state while loading.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant UI as CategorySelect or FilterDrawer · React
  participant Filters as Filters store · Redux Toolkit filters slice
  participant URL as URL mirror · Next.js App Router router
  participant Cache as Product cache · RTK Query in Redux
  participant API as DummyJSON REST API

  alt Phone below 768 px
    Ops->>UI: Tap Filters and stage category or sort in FilterDrawer
    UI-->>Ops: Keep pending values only with no dispatch, request or URL change
    Ops->>UI: Tap Apply
  else Tablet or desktop
    Ops->>UI: Choose an option in CategorySelect
  end
  UI->>UI: Compare staged or chosen values with current Redux filters
  alt Nothing changed
    UI-->>Ops: Close menu or FilterDrawer without dispatch or navigation
  else Category changed
    UI->>Filters: Dispatch setCategory(slug) and reset page to 1
    Filters->>URL: Push canonical URL with router.push and page=1
  else Only sort changed
    UI->>Filters: Dispatch setSort(value) and keep current page
    Filters->>URL: Push canonical URL with router.push keeping current page
  end
  Filters->>Cache: Re-key query args via buildQueryPlan(filters)
  Cache-->>Ops: Show twelve skeleton rows or cards
  alt Category only
    Cache->>API: GET /products/category/{slug}?limit=12&skip=N
  else Category with sort
    Cache->>API: GET /products/category/{slug}?limit=0
  else Category with search
    Cache->>API: GET /products/search?q=term&limit=0
  end
  alt Request succeeds with items
    API-->>Cache: Return products and total
    Cache-->>Ops: Render results and pagination
  else Request succeeds with zero items
    API-->>Cache: Return products [] and total 0
    Cache-->>Ops: Show ProductsEmptyState with Clear filters
  else Request fails
    API--xCache: Network or HTTP error
    Cache-->>Ops: Show ProductsErrorState with Retry
  end
```

### 4.4 Sort

1. Desktop/tablet uses the Sort select; phone uses the Sort by section inside the filter drawer and
   commits only on Apply (4.3). The desktop/tablet trigger shows `Default` when Redux `filters.sort`
   is null; the menu is a closed list of exactly six options:
   - `Default` - dispatch `setSort(null)`.
   - `Price: low -> high` - `price_asc`
   - `Price: high -> low` - `price_desc`
   - `Name: A -> Z` - `title_asc`
   - `Name: Z -> A` - `title_desc`
   - `Rating: high -> low` - `rating_desc`
2. Choosing a different option dispatches `setSort(valueOrNull)`; the URL mirror pushes the
   canonical URL with the new `sort` value (or omits it for Default), keeps `search`/`category`, and
   keeps the current Redux page. Choosing the current option closes the menu without dispatching.
   Invalid `sort` values in a shared URL are sanitised to null during hydration.
3. The list shows skeletons while the new query runs. Sort-only (no search, no category, non-default
   sort) calls `GET /products?limit=12&skip=...&sortBy=<price|title|rating>&order=<asc|desc>` and
   server paginates. Any combination with search or category is a client-side sort case in §5.
4. On success the page renders in the new order; if the current Redux page exceeds totalPages (e.g.
   after a filter combination whose client-filtered total is smaller), the clamp dispatches `clampPage(maxPage)` and the URL mirror replaces the page. Zero results show the empty state;
   failure shows the list error panel with Retry.
5. Changing sort never resets the page unless the page becomes invalid. Default sort returns to the
   API's natural order for server cases and preserves API order for client cases.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant UI as SortSelect or FilterDrawer Sort by section · React
  participant Filters as Filters store · Redux Toolkit filters slice
  participant URL as URL mirror · Next.js App Router router
  participant Cache as Product cache · RTK Query in Redux
  participant API as DummyJSON REST API

  Ops->>UI: Choose Default or one of five sort values
  alt Same value as current Redux sort
    UI-->>Ops: Close menu without dispatch
  else Value differs
    UI->>Filters: Dispatch setSort(value or null) and keep current page
    Filters->>URL: Push canonical URL with router.push adding or removing sort
    Filters->>Cache: Re-key query args via buildQueryPlan(filters)
    Cache-->>Ops: Show twelve skeleton rows or cards for sort-only case
    alt No search, no category and non-default sort
      Cache->>API: GET /products?limit=12&skip=N&sortBy=field&order=direction
    else Search or category present
      Cache->>API: GET search or category endpoint with limit=0
    end
    alt Request succeeds with items
      API-->>Cache: Return products and total
      Cache-->>Ops: Render sorted results with pagination
      opt Page now exceeds totalPages
        Filters->>Cache: Re-key query args after clampPage(maxPage)
        Filters->>URL: Replace mirrored page with router.replace
      end
    else Request succeeds with zero items
      API-->>Cache: Return products [] and total 0
      Cache-->>Ops: Show ProductsEmptyState
    else Request fails
      API--xCache: Network or HTTP error
      Cache-->>Ops: Show ProductsErrorState with Retry
    end
  end
```

### 4.5 Pagination

1. Pagination stays mounted at the results bottom in every state. Controls are enabled only for a
   loaded non-empty result, disabled while fetching and on error, and show `0-0 of 0` (Mode Single)
   on an empty result. When enabled it shows the range `start-end of total` where
   `start = (page - 1) * 12 + 1` and `end = min(page * 12, total)` and page buttons using the
   adaptive window from §8.4; Previous and Next arrows are separate buttons with accessible names
   and are disabled at page 1 and last page. On phone the compact mode shows range, Previous,
   active page, next pages, ellipsis, last page and Next inside 358px.
2. Clicking a page, Previous or Next computes the target page. A disabled arrow click does nothing.
   Any other click dispatches `setPage(targetPage)` in Redux; the URL mirror pushes the canonical
   URL with `page=<target>` and the other Redux filter parameters unchanged.
3. The list shows twelve skeletons; pagination stays mounted disabled while fetching. The fetch
   plan in §5 decides whether the request is server-paginated (`skip = (page - 1) * 12`) or
   client-paginated on the full matching result set, using the Redux filter values.
4. **Negative branch - page exceeds totalPages after data resolves.** The client computes
   `max(1, ceil(total / 12))`, dispatches `clampPage(maxPage)` in Redux, mirrors the clamped page
   with `router.replace`, and the query for the clamped page runs. If `total = 0`, Redux page is 1,
   the mirror URL is `/products?page=1`, and the empty state renders with disabled pagination.
5. **Negative branch - request fails.** The list error panel with Retry renders; Redux filters and
   their URL mirror keep the requested page so Retry repeats that page. After a successful clamped
   fetch the UI shows the clamped page and its range.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant Pag as ProductsPagination · React
  participant Filters as Filters store · Redux Toolkit filters slice
  participant URL as URL mirror · Next.js App Router router
  participant Cache as Product cache · RTK Query in Redux
  participant API as DummyJSON REST API

  Ops->>Pag: Click page number or Previous or Next
  alt Disabled arrow
    Pag-->>Ops: Do nothing
  else Enabled target page
    Pag->>Filters: Dispatch setPage(target)
    Filters->>URL: Push canonical URL with page target via router.push
    Filters->>Cache: Re-key query args with new page
    Cache-->>Ops: Show twelve skeletons and disabled pagination
    alt Server paginated case
      Cache->>API: GET endpoint with limit=12&skip=(target-1)*12
    else Client paginated case
      Cache->>API: GET endpoint with limit=0
    end
    alt Success with items
      API-->>Cache: Return products and total
      Cache-->>Ops: Render page range and adaptive pagination
      opt Target page exceeds totalPages
        Pag->>Filters: Dispatch clampPage(maxPage)
        Filters->>URL: Replace mirrored page with router.replace
        Filters->>Cache: Re-key query args for clamped page
      end
    else Success with zero items
      API-->>Cache: Return products [] and total 0
      Cache-->>Ops: Show ProductsEmptyState and disabled pagination
    else Request fails
      API--xCache: Network or HTTP error
      Cache-->>Ops: Show ProductsErrorState with Retry keeping target page
    end
  end
```

### 4.6 Edit product and optimistic update

1. The operator activates the pencil icon button on a table row, phone list row or card. Pencil has
   the accessible name `Edit <product title>`. Its click opens the Edit/Product dialog at ≥768
   (centered 1024px dialog, radius 24, max height inside viewport with internal scroll) or the
   full-width sheet sliding from the right at <768. Focus moves to the dialog heading or first field;
   focus is trapped inside; Escape and the X close it.
2. The form is prefilled from the product object currently in the RTK Query cache. Header:
   `Edit product`; subtitle `<sku> - <category name> - step N of 4` on the dialog, and
   `Step N of 4` plus the SKU/category line on the sheet. The stepper shows Basic info, Pricing &
   stock, Shipping, Review; completed steps show a check, current step shows its number, later steps
   show numbers. The four steps have the fields, rules and controls in §8.6. `Cancel` (step 1) and
   Back/Continue navigation keep all entered values across steps. Cancel, X or Escape closes
   without any PUT and restores focus to the pencil button.
3. Step-level validation uses RHF + Yup and validates on `Continue`/`Save changes`; invalid fields
   show inline error copy and `aria-invalid`/`aria-describedby`; the card height does not reflow
   beyond its reserved hint line. On failure the current step does not advance and focus moves to the
   first invalid field. Step 4 Review renders three summary cards (Basic information, Pricing &
   variations, Shipping & supplier), each with an Edit action that jumps to that step without
   losing values.
4. `Save changes` validates every step. If any step is invalid, the dialog jumps to the first invalid
   step, shows its errors and focuses the first invalid field; no mutation is sent. If valid, the
   dialog closes immediately and the mutation begins optimistically: the client snapshots the
   affected RTK Query cache entries, applies the new payload to every cached list the product
   belongs to using §8.2: matching rows update in place; a row is removed only from a
   `getProductsByCategory` entry whose cached slug no longer matches; client-sorted arrays re-sort;
   a `searchProducts` `limit=0` array is re-filtered by the active category selector; a page that
   becomes empty is clamped by §4.5. Search membership is server-owned and never re-evaluated locally. The affected row/card shows the optimistic values with a Neutral
   `Saving…` badge.
5. The mutation wrapper draws the simulated-failure check **before** the network call: if
   `Math.random() < 0.2`, reject with a simulated network error without calling DummyJSON;
   otherwise `PUT /products/{id}` with the §5 request. Any non-2xx or network error is a failure.
6. **Failure branch.** The optimistic cache changes are rolled back with `patch.undo()`, restoring
   values, badge, order and total. The Toast viewport shows the dark error Toast (bottom centre,
   342px wide, 16px above the bottom edge, auto-dismiss after 8 seconds): title
   `Couldn't update product`, body `Rolled back to the previous values.`, secondary action `Retry`.
   Retry re-applies the optimistic patch and repeats the same PUT with a fresh 20% simulated check.
   No automatic refetch or invalidation runs.
7. **Success branch.** The response resolves; the optimistic values remain in the RTK Query cache;
   `Saving…` resolves to the badge computed from the returned product's `availabilityStatus` (with
   stock-edit local mapping per §8.4); no invalidation or refetch runs; a success Toast
   (bottom centre, no action, auto-dismiss 4 seconds) shows title `Product updated` and body
   `<title> - <price>` (for example `Apple iPhone 15 Pro - $1,199.00`). Ordering and page stay as
   optimistic update left them.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant Dialog as EditProductDialog or EditProductSheet · React
  participant Form as ProductWizardForm · React Hook Form + Yup
  participant Cache as Product cache · RTK Query in Redux
  participant API as DummyJSON REST API
  participant Overlay as Session edits overlay · Redux Toolkit sessionEdits slice
  participant Toast as Toast · local React queue

  Ops->>Dialog: Click pencil for a server product
  Dialog->>Form: Prefill Step 1 from cached product via productToFormDefaults
  loop Steps 1 to 3
    Ops->>Form: Click Continue or Back
    Form->>Form: Validate current step with Yup step schema
    alt Validation fails
      Form-->>Ops: Show inline errors and focus first invalid field
    else Validation passes
      Form-->>Ops: Advance or go back and keep all values
    end
  end
  Ops->>Form: Click Save changes
  Form->>Form: Validate all four steps with productWizardSchema
  alt Validation fails on any step
    Form-->>Ops: Jump to first invalid step, focus first invalid field and send no PUT
  else Validation passes
    Form->>Dialog: Close dialog
    Form->>Cache: patchProductUpdate snapshots cached lists and any existing getProduct detail and applies optimistic values
    Cache-->>Ops: Show updated values and Saving badge
    alt Simulated failure draw below 0.2 or HTTP or network failure
      Cache->>Cache: Roll back cached lists and existing detail cache via patch.undo
      Note over Overlay: Failed or rolled-back edits leave the session overlay unchanged
      Toast-->>Ops: Show Couldn't update product toast for 8 seconds with Retry
      opt Operator clicks Retry
        Toast->>Cache: Reapply optimistic patch to cached lists and existing detail cache and repeat PUT with fresh Math.random draw
      end
    else Success
      Cache->>API: PUT /products/{id} with UpdateProductRequest
      API-->>Cache: Return 200 updated product
      Cache->>Cache: Keep optimistic values and resolve Saving badge
      Form->>Overlay: Dispatch recordSessionEdit optimistic product for preview overlay
      Toast-->>Ops: Show Product updated toast for 4 seconds
    end
  end
```

### 4.7 Delete product and rollback

1. The operator activates the trash icon button on a table row, phone list row or card. The trash
   button's accessible name is `Delete <product title>`. A confirmation dialog (white, radius 24,
   342×196 on phone, centered at ≥768) opens with title `Delete product?`, body
   `<product title> will be removed from the directory. Past transactions keep their lines.` and
   buttons `Cancel` (quiet) and `Delete` (danger). Focus moves to the dialog; focus is
   trapped; Escape or Cancel closes with no request and returns focus to the trash button.
2. Pressing `Delete` closes the dialog immediately, snapshots the affected RTK Query cache entries,
   removes the product from all cached list entries (server-paginated entries drop the row and
   decrement total; client datasets drop the row), updates range/total and clamps the Redux page via §4.5 (`clampPage` plus the URL mirror's `router.replace`) if the page becomes empty. The removed row disappears from the current view.
3. The mutation wrapper performs the 20% simulated-failure check before the network call. On pass
   it calls `DELETE /products/{id}`. No automatic retry runs.
4. **Failure branch (simulated or HTTP/network error).** `patch.undo()` restores the row at its
   original position, total, range and page; the Toast viewport shows the dark error Toast for 8
   seconds: title `Couldn't delete product`, body `Rolled back to the previous list.`, action
   `Retry`. Retry re-applies the optimistic removal and repeats the same DELETE with a fresh 20%
   check. No refetch occurs.
5. **Success branch.** The deleted product remains removed from the session cache; no refetch or
   invalidation runs. A success Toast (no action, 4 seconds) shows title `Product deleted` and body
   `<title> removed from the directory.` The current page shows the remaining rows; if the delete
   emptied a page above 1, `clampPage` updates Redux, the URL mirror replaces the canonical URL with
   the clamped page, and the query for that page runs. If the result total becomes 0 the Empty state renders at `/products?page=1` with pagination
   mounted disabled showing `0–0 of 0`.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant Dialog as ConfirmDeleteDialog · React
  participant Filters as Filters store · Redux Toolkit filters slice
  participant URL as URL mirror · Next.js App Router router
  participant Cache as Product cache · RTK Query in Redux
  participant API as DummyJSON REST API
  participant Toast as Toast · local React queue

  Ops->>Dialog: Click trash for a server product
  Dialog-->>Ops: Show Delete product? dialog with Cancel and Delete
  alt Cancel or Escape
    Dialog-->>Ops: Close dialog, restore focus to trash button and send no request
  else Delete confirmed
    Dialog-->>Ops: Close dialog immediately
    Cache->>Cache: patchProductDelete snapshots cache and removes product optimistically
    Cache-->>Ops: Remove row and update total
    alt Simulated failure draw below 0.2 or HTTP or network failure
      Cache->>Cache: Roll back cache via patch.undo and restore row, total and page
      Toast-->>Ops: Show Couldn't delete product toast for 8 seconds with Retry
      opt Operator clicks Retry
        Toast->>Cache: Reapply optimistic removal and repeat DELETE with fresh Math.random draw
      end
    else Success
      Cache->>API: DELETE /products/{id}
      API-->>Cache: Return 200 deleted product
      Cache->>Cache: Keep removal and skip any refetch
      Toast-->>Ops: Show Product deleted toast for 4 seconds
      opt Page emptied above page 1
        Cache->>Filters: Dispatch clampPage(maxPage)
        Filters->>URL: Replace mirrored page with router.replace
        Filters->>Cache: Re-key query args for clamped page
      end
    end
  end
```

### 4.8 Empty result and Clear filters

1. Any successful query returning zero items renders the Empty state inside the Results region
   (pagination stays mounted disabled, showing `0-0 of 0`). Its body is
   `Try a different search, or clear the filters to see all products.` and its button is
   `Clear filters`.
2. `Clear filters` dispatches `clearFilters()` in Redux, which resets `search` to `""`, `category`
   to `null`, `sort` to `null` and `page` to `1`. The URL mirror pushes `/products?page=1`; the
   search field empties from Redux, the category select shows `All categories`, the sort select
   shows `Default`, and the default list query starts with skeletons.
3. On success the normal list renders; on failure the list error panel with Retry renders. If the
   categories query failed the category inline error remains independent.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant UI as ProductsEmptyState and toolbar controls · React
  participant Filters as Filters store · Redux Toolkit filters slice
  participant URL as URL mirror · Next.js App Router router
  participant Cache as Product cache · RTK Query in Redux
  participant API as DummyJSON REST API

  Cache-->>Ops: Return zero items for active Redux filters
  Cache-->>UI: Return success with total 0
  UI-->>Ops: Show ProductsEmptyState with No products match
  Ops->>UI: Click Clear filters
  UI->>Filters: Dispatch clearFilters() resetting search, category, sort and page
  Filters->>URL: Push /products?page=1 via router.push
  Filters->>Cache: Build default query args via buildQueryPlan(filters)
  Cache-->>Ops: Show twelve skeleton rows or cards
  Cache->>API: GET /products?limit=12&skip=0
  alt Default list succeeds
    API-->>Cache: Return first page products and total
    Cache-->>Ops: Render default directory table or cards
  else Default list fails
    API--xCache: Network or HTTP error
    Cache-->>Ops: Show ProductsErrorState with Retry
  end
```

### 4.9 Product preview dialog (read-only, owner 20A/21A/22A)

1. Every row, phone row and card action group renders three 44×44 icon buttons in order eye →
   pencil → trash: accessible names `View <title>`, `Edit <title>`, `Delete <title>`. The eye opens
   `ProductPreviewDialog`; the action pill is 132×44. Pencil/trash keep the Edit/Delete flows in
   §4.6/§4.7 unchanged.
2. The preview uses the same `ModalDialog` shell as Edit: heading `Product preview`, subtitle
   `<sku> - <category name>` (skeleton bar while loading), close button `Close product preview`.
   Its single scrolling body renders the shared review sections (Basic information, Pricing &
   variations, Shipping & supplier) with every create/edit field, **no stepper**, no form inputs,
   no Edit buttons and no Cancel/Save actions. Focus moves to the heading on open, is trapped, and
   Escape/X closes back to the eye trigger.
3. Loading and cache: RTK Query caches `getProduct` by id (global `keepUnusedDataFor: 86400`).
   For a server-origin product with a fulfilled detail cache entry, the dialog opens immediately
   with that cached data (no GET, no skeleton). On a cache miss, the dialog opens immediately with
   `aria-busy` skeleton geometry matching all three review sections (`ProductPreviewSkeleton`,
   `role="status"` `Loading product preview...`, subtitle skeleton), fetches `GET /products/{id}`,
   and swaps to the fresh product once it resolves. The close button/Escape work during loading;
   closing bumps the preview request id so a late response cannot reopen or mutate the closed
   dialog. Session-local previews skip the skeleton and show cached row values immediately.
4. Preview uses the same enter/exit animation and close lifecycle as Edit: sheet slides up/down
   on phone, dialog fades in/out on desktop (200/160 ms; 260 ms fallback timeout); closing state
   sets `data-dialog-state="closing"` and blocks pointer events until the exit animation ends or
   the reduced-motion fast path closes immediately; the parent close callback and eye-trigger
   focus restore run once after that transition.
5. Data and session overlay: a session-local product renders the cached row with zero HTTP. A
   server-origin product requests `GET /products/{id}` only when no fulfilled detail cache entry
   exists; the response is mapped with `toProduct` and stored in the RTK Query `getProduct` cache.
   Reopening the same product in the same session is a cache hit (zero GET, no skeleton); cache
   expiry or reload returns to the cache-miss fetch. A successful server-origin edit records the
   optimistic product in the in-memory `sessionEdits` slice; preview reads (both a fresh cache-miss
   response and a cached detail hit) merge `{ ...serverProduct, ...sessionEdit }` so session
   values win while the fetch still happens on cache miss. Unedited products have no overlay and
   continue to show fresh server values. The overlay lives only in Redux memory and resets on
   reload. Repeated clicks race latest-request-wins.
6. Failure: a non-2xx or network GET clears the loading preview and shows the existing dark error
   toast `Couldn't load product` / `Check your connection and try again.` with `Retry`; no stale data
   is shown and no PUT/DELETE is sent. Retry repeats the GET and opens the preview immediately with
   the skeleton again.
7. Edit patches cache: `patchProductUpdate` updates cached lists and, only when an existing
   `getProduct` detail entry exists for that product, patches that entry to the optimistic product
   (with the same undo on rollback and re-apply on Retry). It never creates/seeds a detail entry
   when none exists. A successful server-origin update also dispatches `recordSessionEdit` with
   the optimistic product; failed/rolled-back attempts do not change the overlay (a previous
   successful overlay remains) and Retry success records the optimistic product. So previewing A,
   editing A and saving shows the updated detail on the next preview open with zero GET; editing B
   without a cached detail leaves no detail entry, so the next preview B open is a cache-miss
   fetch with skeleton whose fetched server data is then overlaid with B's session values so
   preview matches the list. The Edit dialog itself remains cache-prefilled with zero
   `GET /products/{id}` requests; because DummyJSON PUT is echo-only, the cached detail and
   overlay reflect the optimistic edit until reload/expiry while the server keeps originals.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant UI as ProductsDirectory and ProductPreviewDialog · React client
  participant Overlay as Session edits overlay · Redux Toolkit sessionEdits slice
  participant Cache as Product detail and list cache · RTK Query in Redux
  participant API as DummyJSON REST API
  participant Toast as Toast · local React queue

  Ops->>UI: Click eye View product title and remember trigger button
  alt Session-local product
    UI-->>Ops: Open preview immediately with cached row values and no HTTP or skeleton
  else Server product
    UI->>Cache: Read getProduct id detail cache entry via select
    alt Fulfilled detail cache hit
      Cache-->>UI: Return cached detail product
      UI->>Overlay: Read selectSessionEdit id overlay
      UI-->>Ops: Open immediately with cached detail merged with session overlay and no GET or skeleton
    else Cache miss
      UI->>Overlay: Read selectSessionEdit id overlay
      UI-->>Ops: Open immediately with ProductPreviewSkeleton aria-busy and Loading product preview status
      Cache->>API: GET /products/{id}
      alt Fetch succeeds
        API-->>Cache: Return raw product mapped with toProduct
        UI->>Overlay: Read latest session edit overlay
        UI-->>Ops: Swap skeleton for review sections showing server values overlaid with session edit
      else Fetch fails
        API--xCache: Network or HTTP error
        UI->>UI: Clear loading preview and bump request id
        Toast-->>Ops: Show Couldn't load product toast for 8 seconds with Retry
        opt Operator clicks Retry
          Ops->>UI: Click Retry
          UI-->>Ops: Reopen preview immediately with skeleton and repeat GET
        end
      end
    end
  end
  opt Operator closes with X or Escape during or after loading
    UI->>UI: Run sheet or dialog closing animation and bump preview request id
    UI-->>Ops: Ignore late response, unmount dialog and restore focus to eye trigger
  end
```

## 5. External API and query contract

### 5.1 URL query contract

The Redux `filters` slice is the source of truth for `search`, `category`, `sort` and `page` after
initial hydration. The URL is a canonical, shareable mirror of Redux: it hydrates Redux on initial
load, complete reload, shared link and browser Back/Forward, and it mirrors every Redux change.
RTK Query args and cache entries derive from the Redux filters; there is no direct UI write to the
URL except through the mirror.

| Param | Type | Default | Presence in canonical URL | Allowed values | Invalid value handling |
|---|---|---|---|---|---|
| `search` | string, trimmed | empty | Omitted when empty | Any text after trim; encoded as a query value | Trim; empty is omitted |
| `category` | string slug | `all` | Omitted when all categories | One of the 24 slugs returned by `GET /products/categories` | Unknown slug dropped with `router.replace` after categories resolve; while categories are loading or failed the slug is kept and shown as a title-cased label |
| `sort` | enum | default (absent) | Omitted when default | `price_asc`, `price_desc`, `title_asc`, `title_desc`, `rating_desc` | Any other value dropped with `router.replace` |
| `page` | positive integer | 1 | **Always present**, including page 1 | `1 … max(1, ceil(total / 12))` once `total` is known | Non-numeric, 0 or negative becomes 1; above totalPages clamps to totalPages with `router.replace` |

Canonical serialization order is fixed: `search`, `category`, `sort`, `page`. Build it with
`URLSearchParams` so values are encoded. Examples:

- Default: `/products?page=1`
- Search: `/products?search=phone&page=1`
- Category and sort: `/products?category=smartphones&sort=price_desc&page=2`
- All four: `/products?search=phone&category=smartphones&sort=price_desc&page=2`

Rules:

- Any query parameter other than the four is removed with `router.replace`.
- `page` is never omitted. Opening `/products` replaces the URL with `/products?page=1`; `/`
  redirects with HTTP 307 to `/products?page=1`.
- User-driven changes use `router.push`; sanitisation and clamping use `router.replace`.
- Changing `search` or `category` sets `page=1` explicitly. Changing `sort` keeps the current page
  unless the resulting total makes it out of range, in which case it clamps. Changing `page` changes
  only `page`. Clear filters resets all four to defaults and yields `/products?page=1`.
- Pagination math: `page = Number(searchParams.get('page') ?? 1)`,
  `skip = (page - 1) * PAGE_SIZE`, `totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))`,
  `start = (page - 1) * PAGE_SIZE + 1`, `end = Math.min(page * PAGE_SIZE, total)`.
  `PAGE_SIZE = 12` is a constant and is deliberately absent from the URL.
- Sharing or refreshing any canonical URL restores the exact view: the same four values produce the
  same query plan, sort, filter and page. `/products?page=1` and `/products` are the only transition
  pair and the transition always ends at the canonical form.

### 5.2 DummyJSON endpoints

The API base URL is `https://dummyjson.com`. There is no authentication, no API key and no cookie.
`Content-Type: application/json` is sent on PUT. CORS is enabled by the public service. The service
is an external demo API and returns errors as `{ "message": string }`, not RFC 7807; the client
normalises every non-2xx response, network failure or simulated failure to the typed error described
in §5.5.

| Endpoint | Auth | Request | Success | Error statuses the client handles | Idempotency / notes |
|---|---|---|---|---|---|
| `GET /products` | none | Query `limit` integer ≥0 (the app sends 12 or 0), `skip` integer ≥0 (omitted when `limit=0`), optional `sortBy` in `price`, `title`, `rating`, optional `order` in `asc`, `desc` | `200` `{ products: RawProduct[], total: number, skip: number, limit: number }` | 400, 404, 429, 500, 502, 503, 504, network failure | Read-only, safe. `sortBy` + `order` is used only for the Sort-only case. |
| `GET /products/search` | none | Query `q` non-empty string, `limit` 12 or 0, `skip` (omitted when `limit=0`) | `200` same page shape | 400, 429, 500, 502, 503, 504, network failure | Read-only, safe. No `sortBy` or `order` is sent to this endpoint. |
| `GET /products/category/{slug}` | none | Path `slug`; query `limit` 12 or 0, `skip` (omitted when `limit=0`) | `200` same page shape; an unknown slug returns `200` with `products: []`, `total: 0` | 400, 429, 500, 502, 503, 504, network failure | Read-only, safe. No `sortBy` or `order` is sent. |
| `GET /products/categories` | none | No query | `200` `Category[]` where `Category = { slug: string; name: string; url: string }` (24 items on 2026-12-16) | 429, 500, 502, 503, 504, network failure | Read-only, safe. Cached for the session; retried only by explicit Retry. |
| `GET /products/{id}` | none | Path `id` integer | `200` the raw `RawProduct` object (`reviews`/meta stripped by `toProduct`) | 400, 404 (`Product with id '{id}' not found`), 429, 500, 502, 503, 504, network failure | Read-only, safe; used by Product preview only for server-origin products, fresh on every open (not reused from cache); never simulated; Edit does not call it |
| `PUT /products/{id}` | none | Path `id` integer; JSON body `UpdateProductRequest` from §5.5 | `200` the product object with the patched fields echoed | 400, 404 (`Product with id '{id}' not found`), 429, 500, 502, 503, 504, network failure | Echo-only: DummyJSON does not persist writes (verified 2026-12-18: PUT /products/1 returned 200 echoing the submitted title, price and stock while a later GET kept the original values; PUT /products/195 and /products/99999 returned 404 with `Product with id '{id}' not found`). No automatic retry; explicit Retry repeats the full PUT once per click. |
| `DELETE /products/{id}` | none | Path `id` integer; no body | `200` the deleted product object plus `isDeleted: true` and `deletedOn` | 400, 404, 429, 500, 502, 503, 504, network failure | Echo-only: the product still exists on a later GET. No automatic retry; explicit Retry repeats the DELETE once per click. |

`RawProduct` carries fields the app does not consume, including `reviews` (which contain reviewer
names and email addresses), `tags`, `warrantyInformation`, `shippingInformation`, `returnPolicy`,
`minimumOrderQuantity` and `meta`. The API layer's response transform builds the slim `Product` model
in §6 and drops those fields before they enter the Redux store. The UI never renders a raw response.

Pagination style: server-side pagination uses `limit` and zero-based `skip`, with `total` in the body;
the page size is always 12 and the URL uses one-based `page`. Client-side pagination calls
`limit=0` once and slices the returned array. `limit=0` returns all matching rows (verified: 194 for
`/products`, 23 for `/products/search?q=phone`, 16 for `/products/category/smartphones`).

### 5.3 Fetch plan matrix (strict-docs, owner-confirmed 4A)

`q = search`, `slug = category`, `s = sort` (non-default only). Every row uses `PAGE_SIZE = 12` and
`skip = (page - 1) * 12`. The table is the complete contract for every combination; no other API call
pattern is allowed in Phase 1.

| Case | Redux filter condition | Fetch | Filter / sort | Paginate | Total used for range / pages |
|---|---|---|---|---|---|
| Default | no search, no category, sort default | `GET /products?limit=12&skip={skip}` | none | Server | `total` from response |
| Search only | search set, no category, sort default | `GET /products/search?q={q}&limit=12&skip={skip}` | none | Server | `total` from response |
| Category only | no search, category set, sort default | `GET /products/category/{slug}?limit=12&skip={skip}` | none | Server | `total` from response |
| Sort only | no search, no category, sort set | `GET /products?limit=12&skip={skip}&sortBy={field}&order={direction}` | Server sort | Server | `total` from response |
| Category + Sort | no search, category set, sort set | `GET /products/category/{slug}?limit=0` | Client sort, then category already applied by endpoint | Client `slice(skip, skip + 12)` | `filtered.length` |
| Search + Sort | search set, no category, sort set | `GET /products/search?q={q}&limit=0` | Client sort | Client `slice(skip, skip + 12)` | `filtered.length` |
| Search + Category | search set, category set, sort default | `GET /products/search?q={q}&limit=0` | Client filter `product.category === slug` | Client `slice(skip, skip + 12)` | `filtered.length` |
| Search + Category + Sort | all three set | `GET /products/search?q={q}&limit=0` | Client filter category, then client sort | Client `slice(skip, skip + 12)` | `filtered.length` |

Notes:

- The client never sends `sortBy` or `order` to `/products/search` or `/products/category/{slug}`.
- The client never sends `limit` in the URL query string.
- Server cases display the API `total`; client cases display `filtered.length` after the client
  filter and before slicing. The pager range always uses `total` as defined in the last column.
- Client sorting is stable: compare the mapped field, then break ties by `id` ascending. Default
  sort preserves the API array order. `title` comparisons use
  `a.title.localeCompare(b.title, 'en', { sensitivity: 'base' })`; `price` and `rating` are numeric.
- `search` input is trimmed before being put in `q`; the client does not re-filter search matches.

### 5.4 Sort mapping

| Redux `filters.sort` | Menu label | Server `sortBy` | Server `order` | Client field and direction |
|---|---|---|---|---|
| absent (default) | `Default` | none | none | none (preserve API order) |
| `price_asc` | `Price: low → high` | `price` | `asc` | `price` ascending |
| `price_desc` | `Price: high → low` | `price` | `desc` | `price` descending |
| `title_asc` | `Name: A → Z` | `title` | `asc` | `title` ascending |
| `title_desc` | `Name: Z → A` | `title` | `desc` | `title` descending |
| `rating_desc` | `Rating: high → low` | `rating` | `desc` | `rating` descending |

Default is not sent to the API and is omitted from the URL; it is the first menu option. Choosing
`Default` removes `sort`.

### 5.5 Mutations, errors and failure simulation

`UpdateProductRequest` (PUT `/products/{id}`):

| Field | Type | Constraint / mapping |
|---|---|---|
| `title` | string | Required, trimmed, 3–100 characters |
| `brand` | string | Required, trimmed, 1–60 characters |
| `category` | string | Required slug from `/products/categories` |
| `description` | string | Required, trimmed, 20–2000 characters |
| `price` | number | Required, greater than 0, at most 2 decimal places |
| `stock` | number | Required whole number, 0 or more |
| `discountPercentage` | number | Optional in the form; blank becomes 0; 0–99; at most 2 decimal places |
| `variations` | `Variation[]` | Required array, may be empty. Each row `{ color: string; size: string; sku: string; extraPrice: number }`; color and size non-empty; SKU matches `^SKU-[A-Z]{2,4}-[0-9]{4}$` and is unique case-insensitively across rows; `extraPrice` is 0 or more with at most 2 decimals |
| `weight` | number | Required, greater than 0 |
| `dimensions` | `{ width: number; height: number; depth: number }` | All required, greater than 0 |
| `requiresSpecialHandling` | boolean | Required checkbox state |
| `hazardousMaterialDisclaimer` | boolean | Present only when `requiresSpecialHandling` is true; must be `true`; omitted when false |
| `specialShippingNotes` | string | Present only when `requiresSpecialHandling` is true; then required, trimmed, 10–1000 characters; omitted when false |

`variations`, `requiresSpecialHandling`, `hazardousMaterialDisclaimer` and `specialShippingNotes` are
custom fields DummyJSON echoes back but does not persist (Flow doc §11). The app stores them in the
session cache for the optimistic product only; a later read from DummyJSON does not contain them.

`DeleteProductResponse` from `DELETE /products/{id}` is normalised to `{ id: number; title: string }`
for the success toast; the rest of the echoed product is ignored.

Error normalisation: every failure is one of `http` (non-2xx status, optional parsed `message`),
`network` (fetch/CORS/DNS failure) or `simulated` (the 20% draw). The UI never renders the server
`message`; copy is fixed by §8.5. Status codes handled explicitly: 400, 404, 429, 500, 502, 503,
504 and any other non-2xx. A 404 on PUT or DELETE is treated as a mutation failure and takes the
same rollback + error toast branch.

Failure simulation wrapper: for `PUT /products/{id}` and `DELETE /products/{id}` only, before the
network call, draw `Math.random()`. If the value is less than `0.2`, reject as `simulated` without
calling DummyJSON; otherwise perform the request. Every attempt (including every Retry click) draws
again. Reads are never simulated. `Math.random()` is the only randomness source; tests replace it
with a deterministic stub.

No automatic retries exist for reads or mutations. User-visible Retry re-invokes the same mutation
once per click with the same payload; the Retry control is disabled while that retry is in flight.
Double-submit is prevented because the Edit dialog closes on save and the delete dialog closes on
confirm before the mutation starts.

## 6. Data model

Phase 1 has no database and no migrations. The "data model" is the client-side `Product` model plus
the Redux `filters` and `ui` slices and the RTK Query cache. Everything is memory-only: reloading the browser restores DummyJSON
data; nothing is written to `localStorage`, `sessionStorage`, IndexedDB or cookies.
the RTK Query cache and UI slice. Everything is memory-only: reloading the browser restores DummyJSON
data; nothing is written to `localStorage`, `sessionStorage`, IndexedDB or cookies.

`Product` (app model after response transform; see §7 for the not-applicable backend boundary):

| Field | Type | Nullability | Source / constraint |
|---|---|---|---|
| `id` | number | required | API primary identifier, integer |
| `title` | string | required | API `title`; 1 line display, truncated with ellipsis |
| `description` | string | required | API `description`; limit 2000 in edit |
| `category` | string | required | API category slug; joined to category display name from `/products/categories` |
| `price` | number | required | API USD price; formatted `en-US` with dollar sign and 2 decimals |
| `discountPercentage` | number | required | API number; edited as 0–99 |
| `rating` | number | required | API number 0–5 |
| `stock` | number | required | API integer ≥0 |
| `brand` | string | required | API `brand` |
| `sku` | string | required | API `sku`; displayed as-is; never edited by the Edit form |
| `weight` | number | required | API `weight` |
| `dimensions` | `{ width: number; height: number; depth: number }` | required | API object |
| `availabilityStatus` | `"In Stock" \| "Low Stock" \| "Out of Stock"` | required | API string; badge source for fetched rows. After a stock edit, local mapping per §8.4; unknown or missing → Neutral `Status unknown` |
| `thumbnail` | string | required (may be empty) | API thumbnail URL; rendered only when non-empty and valid; fallback initials tile when empty or on load error |
| `variations` | `Variation[]` | required in app model, default `[]` | Optional custom API echo; app-only field |
| `requiresSpecialHandling` | boolean | required in app model, default `false` | Optional custom API echo; app-only field |
| `hazardousMaterialDisclaimer` | boolean | optional | Present only when `requiresSpecialHandling` is true; always `true` in payload |
| `specialShippingNotes` | string | optional | Present only when `requiresSpecialHandling` is true |

`Variation = { color: string; size: string; sku: string; extraPrice: number }`.

Response transforms strip at least these API fields before the object enters Redux: `reviews`,
`tags`, `warrantyInformation`, `shippingInformation`, `returnPolicy`, `minimumOrderQuantity`, `meta`,
`images`, `discountPercentage` is retained, and any unknown extra keys. `reviews` carries reviewer
names and email addresses; stripping it keeps that data out of the store and out of every UI path.

Cache and state slices:

| Store key | Shape | Owner | Persistence |
|---|---|---|---|
| `api` | RTK Query `createApi` cache: queries keyed by endpoint + args (`getProducts`, `searchProducts`, `getProductsByCategory`, `getCategories`, `updateProduct`, `deleteProduct`), mutations map | `src/store/api/products-api.ts` | Memory only; cleared on full reload |
| `ui` | `{ viewMode: "table" | "cards" }`, initial `"table"` | `src/store/ui-slice.ts` via `createSlice` | Memory only; resets to `table` on reload |
| `filters` | `{ search: string; category: string | null; sort: SortValue | null; page: number }`, initial `{ search: "", category: null, sort: null, page: 1 }` | `src/store/filters-slice.ts` via `createSlice`; hydrated from URL on load/Back/Forward | Memory only; reset on full reload |

No tag invalidation is configured. After a successful PUT or DELETE the cache is patched in place
and left subscribed; no `refetch`, `invalidateTags` or automatic request follows. The snapshot and
`patch.undo()` behaviour is in §8.2. The only destructive operations are the optimistic removal of a
product row from cached lists and the in-place overwrite of product fields during edit; both are
session-local and undoable. No destructive server operation persists.

## 7. Backend implementation

Not applicable: this is a frontend-only phase, with no backend module, database, queue, job, cache
service or API route handler. The only server-side code is the Next.js shell described in §8.1:
`src/app/page.tsx` performs the `/` redirect, `src/app/products/page.tsx` provides metadata and
renders the route shell, `src/proxy.ts` applies the baseline security headers and CSP, and `src/app/products/error.tsx`
is the route error boundary. Client components call the public DummyJSON API directly via RTK Query.
There is no `src/services/` directory in Phase 1. The RTK Query slice is client cache
configuration, not data access to a private store, and lives in `src/store/` by owner-approved
deviation from the convention's `queries/` example (recorded in §13 and `AGENTS.md`).

## 8. Frontend implementation

### 8.1 Route tree, files and server/client boundaries

| Path | Kind | Responsibility |
|---|---|---|
| `src/proxy.ts` | Next.js 16 proxy | Generate per-request nonce; set request CSP header and mirror the same CSP plus baseline headers on the response. No authentication logic. |
| `src/app/layout.tsx` | Server layout | `lang="en"`, `Inter` via `next/font/google` weights 400/500/600/700 with `display: "swap"` and CSS variable, `export const dynamic = "force-dynamic"` (nonce needs request-time HTML), metadata `title: { default: "Stockroom", template: "%s — Stockroom" }`, description, import `globals.css`, wrap children in the client store provider. |
| `src/app/globals.css` | Tailwind CSS v4 entry | `@import "tailwindcss";` plus the single `@theme` block holding every palette colour, type-size pair, radius, shadow, spacing reference and Inter family variable that §8.4 defines. A global `@media (prefers-reduced-motion: reduce)` reset is included. One `[data-theme="dark"]` block is not built in Phase 1. |
| `src/app/page.tsx` | Server page | Calls `redirect("/products?page=1")`; no UI. |
| `src/app/error.tsx` | Client route boundary | Minimal focus-managed error panel with `Try again` reset; used only for unexpected render errors, never for RTK Query request failures. |
| `src/app/not-found.tsx` | Server page | Simple not-found link back to `/products`. |
| `src/app/global-error.tsx` | Client global boundary | Last-resort root boundary with its own `<html>`/`<body>`, minimal focus-managed panel and `Try again` reset; only for root layout failures. |
| `src/app/global-not-found.tsx` | Server global not-found | Global unmatched-route page with link back to `/products`; uses the same H1 and body tokens as the route shell. |
| `src/app/products/page.tsx` | Server page | Exports metadata `title: "Products"`; renders `<ProductsTopbar />` and `<ProductsDirectory />` directly. The route is dynamic (`force-dynamic` in layout), so `useSearchParams` is available on the server render; no Suspense boundary wraps the shell and no toolbar skeleton exists. |
| `src/app/products/loading.tsx` | Server loading | Route-transition fallback: `<ProductsTopbar />`, a non-interactive toolbar shell with the same dimensions, and a twelve-item `ProductsListSkeleton` with disabled pagination. It never replaces an interactive toolbar within the page. |
| `src/app/products/error.tsx` | Client error | Accessible `role="alert"` panel with `Try again` (`reset()`), focus moved to heading. |
| `src/app/products/_components/ProductsDirectory.tsx` | Client boundary | The single `"use client"` entry: subscribes to the Redux `filters` slice, runs `use-products-query-params` for hydration and URL mirroring, derives query args with `buildQueryPlan`, owns toast state, renders Toolbar + Results + dialogs. Everything below receives typed props. |
| `src/app/products/_components/ProductsTopbar.tsx` | Shared UI (client-safe, no hooks) | Title, subtitle and brand per §8.4; no New product action. |
| `src/app/products/_components/ProductsToolbar.tsx` | Client | SearchField, CategorySelect/SortSelect or phone Filters button, ViewToggle; receives filter values from Redux and dispatches filter actions; the URL hook mirrors the resulting state. |
| `src/app/products/_components/SearchField.tsx` | Client | Local input with debounce hook and clear glyph. |
| `src/app/products/_components/CategorySelect.tsx`, `SortSelect.tsx`, `FilterDrawer.tsx` | Client | Menus, keyboard interaction, pending drawer state and Apply; commit options by dispatching `setCategory` / `setSort` to the Redux filters slice; never call `router.push` directly. |
| `src/app/products/_components/ViewToggle.tsx` | Client | Reads/dispatches `ui` slice; updates Redux only. |
| `src/app/products/_components/ProductsResults.tsx` | Client | State precedence: skeleton, list error, empty, or result; picks Table/Product list or CardGrid by `≥768` and `viewMode`; renders pagination and category error. |
| `src/app/products/_components/ProductsTable.tsx`, `ProductsTableHead.tsx`, `ProductTableRow.tsx` | Client | Table view at ≥768, density Regular (`≥1024`) and Tablet (`768–1023`); Row/Product phone list at `<768` for `table` mode. |
| `src/app/products/_components/ProductsCardGrid.tsx`, `ProductCard.tsx` | Client | Card grid: 3 columns ≥1024, 2 columns 768–1023, 1 column <768. |
| `src/app/products/_components/ProductsPagination.tsx` | Client | Range, adaptive window, Previous/Next, phone compact mode; page clicks dispatch `setPage` to the Redux filters slice. |
| `src/app/products/_components/ProductsEmptyState.tsx`, `ProductsErrorState.tsx`, `CategoryErrorInline.tsx` | Client | Empty panel with `Clear filters` dispatching `clearFilters()`, list error panel with Retry, inline category error with Retry. |
| `src/app/products/_components/ProductsListSkeleton.tsx` | Client/shared | Twelve skeleton rows or cards matching the current table/grid/phone layout at exact row heights (64 table row, 96 phone row, 234 card); no raw skeleton divs. |
| `src/app/products/_components/ProductThumb.tsx`, `BadgeStock.tsx`, `ProductActions.tsx` | Client | Thumbnail-or-initials box, availability badge, eye/pencil/trash (View/Edit/Delete) icon buttons. |
| `src/app/products/_components/EditProductDialog.tsx`, `EditProductStepper.tsx`, `EditProductForm.tsx`, `EditProductReview.tsx`, `ProductPreviewDialog.tsx` | Client | Edit modal/sheet, stepper, RHF + Yup form orchestration, review cards, and read-only preview dialog. |
| `src/app/products/_components/EditProduct/StepBasicInfo.tsx`, `StepPricingStock.tsx`, `StepShipping.tsx`, `VariationsField.tsx` | Client | Four-step field groups and repeatable variations. |
| `src/app/products/_components/ConfirmDeleteDialog.tsx` | Client | Delete confirmation dialog. |
| `src/app/products/_components/ProductsToastViewport.tsx` | Client | Renders the active toast from the FIFO queue; one visible at a time, the next appears after the current dismisses, retries or expires. Each queued error keeps its own Retry callback. |
| `src/app/products/_hooks/use-products-query-params.ts` | Client hook | Only reader/writer of the query string: parses `useSearchParams` with `url-params.ts`, dispatches `hydrateFromUrl` on initial load and external URL changes, mirrors Redux `filters` changes to the canonical URL with `router.push` for user actions and `router.replace` for sanitisation/clamp; guards hydration against echo; returns `ready` to gate query mounts until initial hydration completes; validates category and clamps page through Redux actions. |
| `src/app/products/_hooks/use-search-input.ts` | Client hook | Local input draft, 300 ms debounce that dispatches `setSearch`, sync from Redux `filters.search` on hydration/clear, immediate clear dispatching `setSearch("")`. |
| `src/app/products/_hooks/use-toast-queue.ts` | Client hook | FIFO toast queue: one active toast at a time, each with its own Retry callback and auto-dismiss timer (8 s error, 4 s success). A new toast queues behind the active one rather than replacing it. |
| `src/app/products/(directory)/_hooks/use-product-preview.ts` | Client hook | Reads fulfilled `getProduct` detail cache by id; lazy `GET /products/{id}` loader with `preferCacheValue: true` for cache misses, mapped through `toProduct`. |
| `src/app/products/(directory)/_lib/session-preview.ts` | Pure module | Merges a fetched/cached server product with the in-memory session edit overlay (`{ ...serverProduct, ...sessionEdit }`, session values win) for preview reads. |
| `src/store/session-edits-slice.ts` | Redux slice | Records successful server-origin optimistic edits by product id (`recordSessionEdit`) and selects them for preview (`selectSessionEdit`); in-memory only, resets on reload. |
| `src/app/products/_lib/url-params.ts`, `query-plan.ts` | Pure modules | Canonical parse/serialize/sanitize and fetch-plan selection; unit-tested without React. |
| `src/app/products/_lib/edit-product-schema.ts`, `edit-product-defaults.ts`, `availability.ts`, `monogram.ts`, `pagination.ts` | Pure modules | Yup schema; product-to-form defaults; stock/status mapping; initials; adaptive page window. |
| `src/app/products/_components/ui/Button.tsx`, `Icon.tsx`, `FieldInput.tsx`, `FieldTextarea.tsx`, `FieldSelect.tsx`, `FieldCheckbox.tsx`, `ModalDialog.tsx`, `SegmentedView.tsx`, `Badge.tsx`, `Toast.tsx`, `SkeletonText.tsx`, `SkeletonImage.tsx`, `SkeletonAvatar.tsx`, `SkeletonButton.tsx` | Shared primitives | Domain-agnostic UI primitives used by the route; no domain imports. |
| `src/store/index.ts`, `StoreProvider.tsx`, `typed-hooks.ts`, `filters-slice.ts`, `ui-slice.ts`, `api/products-api.ts`, `api/simulated-failure.ts`, `api/cache-patch.ts` | Client store | `configureStore`, Provider, typed hooks, filters slice (`search`, `category`, `sort`, `page`), UI slice (`viewMode`), RTK Query slice, failure wrapper, optimistic cache helpers. |
| `src/types/product.types.ts` | Shared types | `Product`, `Variation`, `Category`, query args, response shapes, `SortValue`, `SortField`, `UpdateProductRequest`. No `any`; no non-null assertions. |
| `src/lib/cn.ts`, `src/lib/format-price.ts` | Pure helpers | `cn` (clsx + tailwind-merge), `formatPrice` (`Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })`). |
| `src/constants/inventory.ts` | Constants | `API_BASE_URL`, `PAGE_SIZE = 12`, `SEARCH_DEBOUNCE_MS = 300`, `SIMULATED_FAILURE_RATE = 0.2`, `TOAST_ERROR_MS = 8000`, `TOAST_SUCCESS_MS = 4000`, `CATEGORY_MENU_MAX_HEIGHT = 320`, `CATEGORY_DRAWER_LIST_MAX_HEIGHT = 250`, `SKU_PATTERN`, category/sort option lists. |
| `src/testing/**`, `e2e/**` | Test support | MSW server, handlers, fixtures, render helper; Playwright specs. |

Server/client boundary rules: the page shell, redirect, metadata, `loading.tsx`, `error.tsx`,
`global-error.tsx` and `global-not-found.tsx` stay server. `ProductsDirectory.tsx` is the single
`"use client"` entry and its children inherit it. The page shell renders Topbar and Directory
directly; the route is dynamic (`force-dynamic` in layout), so `useSearchParams` is available on the
server render and no Suspense boundary wraps the toolbar. The LCP H1 is rendered immediately by the
server shell. No route handler or server data fetch exists.

### 8.2 Store, RTK Query slice and optimistic cache mechanics

- `src/store/index.ts` builds `configureStore({ reducer: { filters: filtersReducer, ui: uiReducer,
  api: productsApi.reducer }, middleware: (getDefault) => getDefault().concat(productsApi.middleware)
  })`; exports `RootState` and `AppDispatch`; `StoreProvider.tsx` is a `"use client"` wrapper around
  `react-redux` `Provider`.
- `filters-slice.ts` uses `createSlice` with `name: "filters"` and
  `initialState: { search: "", category: null, sort: null, page: 1 }` typed as
  `FiltersState = { search: string; category: string | null; sort: SortValue | null; page: number }`.
  Reducers: `hydrateFromUrl(state, PayloadAction<FiltersState>)` replaces the values only when the
  sanitised URL values differ; `setSearch(state, PayloadAction<string>)` sets the trimmed search and
  `page = 1`; `setCategory(state, PayloadAction<string | null>)` sets the slug/null and `page = 1`
  when it differs; `setSort(state, PayloadAction<SortValue | null>)` sets the sort value/null and
  keeps the page when it differs; `setPage(state, PayloadAction<number>)` sets a positive integer
  page; `clampPage(state, PayloadAction<number>)` lowers `page` to `max(1, payload)` only when lower;
  `clearFilters()` returns the initial state. Selectors: `selectFilters`, `selectFilterPage`. No
  other fields and no persistence.
- `ui-slice.ts` uses `createSlice` with `name: "ui"`, `initialState: { viewMode: "table" }`, reducer
  `setViewMode(state, action: PayloadAction<"table" | "cards">)`. No other fields, no persistence.
- `api/products-api.ts` uses `createApi` with `reducerPath: "api"`, `baseQuery: fetchBaseQuery({
  baseUrl: API_BASE_URL })`, and options `refetchOnFocus: false`, `refetchOnReconnect: false`,
  `refetchOnMountOrArgChange: false`, `keepUnusedDataFor: 86400`. No tags and no `invalidateTags` are
  declared; the cache lasts the application session and edits survive tab switches.
- Endpoints: `getProducts` (`GET /products`), `searchProducts` (`GET /products/search`),
  `getProductsByCategory` (`GET /products/category/{slug}`), `getCategories` (`GET /products/categories`),
  `updateProduct` (`PUT /products/{id}`), `deleteProduct` (`DELETE /products/{id}`). All list
  responses pass through `transformResponse` to map every raw product to the slim `Product` model and
  to return `{ products, total, skip, limit }`; `getCategories` returns `Category[]`; mutations return
  the mapped product for PUT and `{ id, title }` for DELETE. There is no endpoint or hook for
  `/products/new`, `/products/add` or any create flow.
- Query args are plain serialisable objects: `getProducts`: `{ limit: 12 | 0; skip?: number; sortBy?:
  "price" | "title" | "rating"; order?: "asc" | "desc" }`; `searchProducts`: `{ q: string; limit: 12 | 0;
  skip?: number }`; `getProductsByCategory`: `{ slug: string; limit: 12 | 0; skip?: number }`. `skip`
  is omitted when `limit` is 0. `getCategories` has no arg. The query planner `buildQueryPlan(filters)` returns exactly one of these arg objects for the
  current Redux `FiltersState`.
- `api/simulated-failure.ts` exports `drawMutationFailure(random = Math.random): boolean =
  random() < SIMULATED_FAILURE_RATE`. The mutation wrapper for PUT and DELETE only calls it before
  invoking `baseQuery`; a true draw throws a typed `simulated` error without network traffic. The
  wrapper is injectable in tests through the random parameter; production uses `Math.random`.
- `api/cache-patch.ts` owns the optimistic edits with RTK Query's `updateQueryData` utilities and
  returns patch collections so each patch can be undone. On update start it snapshots and patches
  every cached list entry that contains `product.id` across `getProducts`, `searchProducts` and
  `getProductsByCategory`. It never re-evaluates search membership locally: `searchProducts` entries
  and `getProducts` entries update the matching row in place and keep the row's position and the
  query total. `getProductsByCategory` entries (both server-paginated and `limit=0`) whose cached `slug` differs
  from the edited category remove the row and decrement that entry's `total`; entries whose slug
  matches update in place. `searchProducts` `limit=0` datasets keep the full array; the client
  category filter, sort and pagination selector recomputes the visible page and total from that
  array, and never evaluates search membership or removes a row because of a title change.
  Server-paginated entries keep their existing order; the edited values are shown in place and the
  UI clamps the page only if its current page becomes empty. PUT success keeps the
  optimistic values (including locally mapped `availabilityStatus` after a stock edit) and drops the
  snapshot; PUT failure calls `undo()` on every collected patch. Delete snaps the same way: it
  removes the product from every cached list entry containing the id and decrements that entry's
  total and length; on success it keeps the removal, on failure it calls `undo()`. A server-paginated
  page that loses a row shows the remaining items; its range start stays `(page - 1) * 12 + 1`,
  its range end is clamped to rendered rows (`min(start + items.length - 1, total)`), ordinal
  positions are not renumbered after the gap, and it is not backfilled. No refetch or invalidation is
  called in either branch; writes are session-local and a fresh fetch returns DummyJSON's original
  data because its writes do not persist.
- Simulated/HTTP/network failure is caught by the component's mutation wrapper, which shows the error
  Toast; Retry calls the same mutation hook again with the same args, so the optimistic patch is
  re-applied and a fresh random draw is made. The patch helpers are pure functions testable without a
  browser. `Saving…` is derived from pending mutation state per product id (the affected row or card
  shows a Neutral badge until settle). There is no separate `saving` field in the store.
- No `createAsyncThunk` is needed: RTK Query owns server data and `createSlice` owns the `filters` and `ui` state, which satisfies the Techstack row "RTK slices must use `createSlice` or `createAsyncThunk`".


### 8.3 URL hook, 3-way sync and query wiring

- The Redux `filters` slice is the source of truth for `search`, `category`, `sort` and `page` after
  hydration. The URL is a mirror of it; RTK Query args and cache entries are keyed from it. This is
  the owner-approved 3-way sync (C3C): every committed filter value exists in Redux state, in the
  URL query string and as an RTK Query query argument/cache key, and all three agree after each
  settled transition.
- `use-products-query-params.ts` is the only place that reads or writes the query string. It reads
  `useSearchParams`, `usePathname`, `useRouter`; parses with the pure functions in `url-params.ts`;
  dispatches `hydrateFromUrl(sanitised)` when the parsed URL values differ from `selectFilters`.
  A `hydratingRef` suppresses the mirror write during that dispatch, so the URL change that caused
  hydration never echoes back as a navigation.
- URL hydration runs on initial mount and on every external URL change (Back/Forward, shared link,
  reload). The hook returns `ready`: it becomes true immediately after the first `hydrateFromUrl`
  dispatch, and `ProductsDirectory` mounts the category and list query hooks only when ready, so a
  deep link sends one list request with the hydrated args, never a default-args request first. If
  sanitisation changes the URL (missing `page`, unknown param, invalid `sort`, invalid `category`
  after categories resolve), the hook calls `router.replace(canonicalHref)` once; user actions never
  use replace. After hydration the controls read from Redux, not from the URL.
- Mirroring: a selector-backed effect watches `selectFilters`. When the canonical URL built from
  Redux differs from `pathname + search` and hydration is not active, it calls
  `router.push(canonicalHref, { scroll: false })` for user-driven changes, or
  `router.replace(canonicalHref)` when `replaceNextRef` was set for a correction (`clampPage`,
  unknown-category drop, URL sanitisation). Because the mirror compares the canonical string and
  suppresses hydration echoes, there is exactly one URL write per committed user action and no loop
  between Redux filters, URL mirror, RTK Query args and input.
- Category validation: while categories are loading, a slug from the URL stays in Redux filters and
  the URL mirror and is displayed title-cased; once categories resolve and the slug is unknown,
  dispatch `hydrateFromUrl({ ...filters, category: null })` with `replaceNextRef` set and keep the
  resolved page; the two catalog queries are independent.
- Page clamping: after a list result resolves, if `page > max(1, ceil(total / 12))`, set
  `replaceNextRef` and dispatch `clampPage(maxPage)`; if `total === 0`, clamp to 1. The delete
  success path uses the same `clampPage` with replace. The resulting Redux page change re-keys the
  query args and fetches the clamped page.
- The fetch plan is selected by `query-plan.ts` from the Redux `FiltersState` using the table in
  §5.3. It returns `{ endpoint, args, mode: "server" | "client", clientFilter?:, clientSort?: }`;
  the directory selects the matching RTK Query hook by endpoint and passes `args`. For client cases
  it runs the pure `applyClientStage(products, filters)` helper: filter category, sort, then slice by
  `PAGE_SIZE`. For server cases it maps the API response page directly and uses `total` from the
  response.
- Search input remains a local draft inside `use-search-input.ts` until the 300 ms debounce fires;
  only then does it dispatch `setSearch(trimmed)` (which sets page 1) and commit the search into all
  three layers. The clear glyph dispatches `setSearch("")` immediately and cancels the timer. The
  input value syncs from Redux `filters.search` when a URL hydration or `clearFilters` changes it;
  this external sync never dispatches `setSearch`.

### 8.4 Visual system, layout and components

**Design tokens (`src/app/globals.css` `@theme`, palette names only; exact design hexes):**

| Palette token | Hex | Design role it replaces |
|---|---|---|
| `--color-ink-950` | `#16161A` | Primary/500 · Ink; Text/Primary |
| `--color-ink-800` | `#2A2A31` | Primary/700 Ink 700 |
| `--color-ink-500` | `#5C5C66` | Text/Secondary |
| `--color-ink-400` | `#8F8F99` | Text/Tertiary (contrast exception C1B) |
| `--color-ink-300` | `#B8B8C0` | Toast body on dark |
| `--color-white` | `#FFFFFF` | Surface |
| `--color-warm-50` | `#F7F7F5` | Surface/Sunken; table head, thumb mat |
| `--color-warm-100` | `#F4F4F2` | Canvas |
| `--color-warm-200` | `#E4E4DF` | Border; row dividers |
| `--color-warm-300` | `#D6D6D0` | Border/Strong |
| `--color-coral-100` | `#FDEDE7` | Accent/100 |
| `--color-coral-500` | `#F0552B` | Accent/500 selection, checks, focus ring |
| `--color-coral-600` | `#D4441C` | Accent/600 accent text on light tints |
| `--color-green-100` | `#E3F5EA` | Success/100 badge background |
| `--color-green-500` | `#1B7F4B` | Success/500 |
| `--color-amber-100` | `#FBF0D4` | Warning/100 |
| `--color-amber-500` | `#8A6100` | Warning/500 |
| `--color-red-100` | `#FBE7E4` | Danger/100 |
| `--color-red-500` | `#C0342C` | Danger/500 |
| `--color-skeleton` | `#EBEBE6` | Skeleton (the single documented semantic token) |

Role mapping in components: text primary `ink-950`; secondary `ink-500`; tertiary `ink-400`
(C1B exception); canvas `warm-100`; surface `white`; sunken `warm-50`; border `warm-200`; strong
border `warm-300`; accent selection/check `coral-500`; accent text `coral-600`; status tones use the
100 background + 500 text pairs (`green`, `amber`, `red`). `Pencil`, `trash`, `search`, `chevron`,
`close`, `check`, `table`, `grid` and other icons use `ink-500` at rest and `ink-950` on hover;
icon buttons have 44×44px hit areas and 24px icon boxes (stroke 1.8, round caps); inline table icons
may use 16px boxes but still sit in a 44px target. No raw hexes or arbitrary colour values in JSX.

**Type scale (Inter; `--text-*` pairs include line-height):**

| Token | Size / line-height | Weight | Tracking | Use |
|---|---|---|---|---|
| `text-display` | 40/44 | 700 | -1.2px | Foundations sample only; not used in the Phase 1 route |
| `text-h1` | 28/34 | 700 | -0.6px | Wide Topbar title `Products` |
| `text-h2` | 20/26 | 700 | -0.3px | Dialog title (`Edit product`, `Delete product?`), empty/error headings |
| `text-h3` | 17/22 | 600 | -0.2px | Tablet/phone Topbar title, Review card headings and section titles |
| `text-body` | 15/22 | 400 | 0 | Toast titles/body, Review values |
| `text-body-strong` | 15/22 | 600 | 0 | Emphasis in body contexts |
| `text-small` | 13/18 | 400 | 0 | Row names, category text, price, field inputs |
| `text-label` | 12/16 | 600 | +0.2px | Buttons, badge labels, stepper labels |
| `text-caption` | 11/14 | 500 | 0 | SKU, meta, captions, helper text |
| `text-micro` | 10/12 | 600 | +0.2px | Table column heads, stock badge text |

Spacing follows the 4pt grid: 4, 8, 12, 16, 20 (Topbar air), 24, 32, 48, 64. Radius tokens:
`--radius-8` (badges, chips, thumbs in table), `--radius-12` (inputs, tiles, compact buttons),
`--radius-16` (cards, menus, toast), `--radius-24` (dialogs/sheets), `--radius-pill` 999.
Shadows: `--shadow-sm: 0 1px 2px 0 rgb(22 22 26 / 0.06)` (cards/table), `--shadow-md: 0 8px 24px 0
rgb(22 22 26 / 0.08)` (popovers, drawer), `--shadow-lg: 0 24px 48px 0 rgb(22 22 26 / 0.14)` (dialogs,
toast). These are the only three shadow levels; do not invent more.

**Layout by breakpoint:**

| Breakpoint | Content width / gutters | Topbar | Toolbar | Results |
|---|---|---|---|---|
| `≥1024px` (desktop, includes 1280 and 1920) | 1024 max-width centred; at 1280 x=128, at 1920 x=448; no side rail | 128px tall; 20px top air; Brand (32×32 mark + wordmark `Stockroom`); `Products` 28/34 at y=60; `Product directory` 13/18 at y=98; no right-hand action | 12px below Topbar; 44px high; Search grows to 448px (Wide full row), 12px gaps; Category 200px, Sort 180px, segmented View toggle 160×44 | 16px below toolbar; table card 1024 with 16px padding (row 992), table head 1024×44; card grid 3 columns, gap 16; card measured 330–332px wide × 234px |
| `768–1023px` (tablet) | 720 inner with 24px gutters | 72px tall; `Products` 17/22 at y≈25; no brand, no subtitle, no action | 16px below Topbar; search flexible ≈280px, Category 160px, Sort 120px, compact View toggle 98×44; 12px gaps | 20px below toolbar; table card 720 with 16px padding (row 688, head 720×44); card grid 2 columns 352px with 16px gap |
| `<768px` (phone, 390 baseline) | 358 inner with 16px gutters | 60px tall; `Products` 17/22 at y≈19; no brand, no subtitle, no action | Search 358×44; 12px gap; second row: secondary `Filters` button 104×44 aligned left (with plus icon per design) and compact icon-only View toggle 98×44 at right, 12px gap; toolbar total 100 high | 24px below toolbar; `table` mode renders Row/Product 358×96; `cards` mode renders Card/Product 358px wide; 1 column; pagination compact 358×56 |

Mobile-first Tailwind: base styles are phone, `md:` applies tablet, `lg:` applies desktop. Component-
level responsiveness uses `@container` queries where a component's layout depends on its container
(not viewport). The only JS viewport switching is not needed: phone vs tablet/desktop rendering uses
CSS classes; dialogs use `<dialog>` styled as a centered dialog at `md:` and as a full-height right
sheet at base. The phone drawer width is `min(342px, 100vw - 48px)` (342px at 390) and is right-
anchored with a 40% ink scrim; desktop category menu width 320px, max-height 320px; sort menu width
220px.

**Components and shared primitives:**

| Component file | Visual responsibility | States / notes |
|---|---|---|
| `_components/ui/Button.tsx` | Variants Primary (ink-950 bg, white label, radius 12 regular / 10 compact), Secondary (white bg, ink-950 label, warm-200 border), Quiet (no bg, ink label), Ghost (no bg, coral-600 label), Danger (red-500 bg, white label); sizes Regular 148×44 (forms/dialogs), Compact 132×36 (only if a compact action is needed); label 13/18 600 or 12/16 for compact | default, hover, focus-visible coral ring, disabled, loading (disabled with no layout change). Full-width stacked at phone for form actions |
| `src/components/Icon.tsx` | One inline-SVG icon component driven by a name union for the Phase 1 set (search, chevron-down, chevron-left, chevron-right, close, check, table, grid, plus, pencil, eye, trash, alert, filters, sort) | `aria-hidden="true"`; icon-only buttons supply `aria-label`; no third-party icon package |
| `_components/ui/FieldInput.tsx`, `FieldTextarea.tsx`, `FieldSelect.tsx`, `FieldCheckbox.tsx` | 44px control box, radius 12, white surface, warm-300 border, 12px horizontal padding; label 12/16, hint/error line below 11/14; Field/Select uses the custom menu; Field/Checkbox 20×20 box with coral check | Filled/empty/focused/error; error sets a red-500 border and red-500 text, `aria-invalid`, `aria-describedby`; field total height 86px (textarea 134px) and height is stable between hint and error |
| `_components/ui/ModalDialog.tsx` | Native `<dialog>` wrapper, white surface, radius 24, shadow lg, scrim 40% ink, centered at `md:` (1024px wide form dialog), right sheet on phone; focus trap and restore; Escape closes | Uses `showModal()`, content scrolls inside max 90vh; heading linked with `aria-labelledby`; never traps without a visible close control |
| `_components/ui/SegmentedView.tsx` | 44px high warm-50 track, active segment white with shadow sm; compact 98×44 icon-only variant with accessible `aria-pressed`/radio semantics and labels `Table view` / `Cards view` | Positions match design: wide 160×44 with text labels; phone compact 98×44; Redux `viewMode` is the only state |
| `_components/ui/Badge.tsx`, `_components/ui/Toast.tsx`, `_components/ui/Skeleton*.tsx` | Generic badge shell, toast shell (dark `ink-950`, radius 16, 342×80, icon circle 28px, title 13/18, body ink-300 11/14, optional Secondary Retry button), skeleton primitives (`SkeletonText` with real dummy text and `text-transparent`, `SkeletonImage` with aspect classes, `SkeletonAvatar`, `SkeletonButton`; `aria-hidden="true"` and `animate-pulse` on every skeleton element) | Toast `role="alert"`/`status` handled by the viewport; skeletons never contain visible text; no dummy image fetch |
| `src/app/products/_components/SearchField.tsx` | Field/Search 44px high, search glyph at left, placeholder `Search products…`, clear glyph when filled; radius 12; filled text 13/18 | Empty and filled states; `aria-label="Search products"`; controlled by `use-search-input` (local draft dispatching `setSearch` after 300 ms; clear dispatches immediately); clear action has accessible name `Clear search` |
| `CategorySelect.tsx` / `SortSelect.tsx` | Select trigger 44×44 with `aria-haspopup="listbox"`, `aria-expanded` and `aria-controls` pointing to the listbox; value text 13/18, chevron-down; open menu surface white radius 16 shadow md; category menu has top search field (`role="combobox"`, `aria-controls` the listbox), listbox `role="listbox"` `aria-label="Categories"`, options `role="option"` with `aria-selected`, max-height 320, rows 34px at ≥768 and 44px in the phone drawer, selected white pill + coral check; sort menu 220px, six rows, `role="listbox"` `aria-label="Sort by"` with `role="option"` rows | Closed/open; loading/error states for categories; keyboard Up/Down/Home/End/Enter/Escape with active option; choosing commits `setCategory` or `setSort` to Redux filters and the URL mirror pushes; menus close on Escape/outside click and restore trigger focus |
| `FilterDrawer.tsx` | `<dialog>`-based right sheet 342px wide, 100% height, 40% scrim; two accordion sections Category and Sort by expanded by default, each header a button with `aria-expanded` and `aria-controls`; selected row white pill + coral check; search field for categories (`role="combobox"`) and listbox `role="listbox"`; list capped 250px; footer Apply full-width | Pending local state only: no Redux dispatch, URL write or API until Apply; Apply dispatches changed category/sort actions and the mirror pushes; X/Escape/backdrop discard and restore focus; with no change Apply closes with no navigation |
| `ProductsTable.tsx` + `ProductsTableHead.tsx` + `ProductTableRow.tsx` | Table card surface white radius 16 shadow sm; head warm-50 radius top 16 height 44 with `PRODUCT`, `CATEGORY`, `PRICE`, `STOCK`, `STATUS` 10/12 600 uppercase, ink-400; rows 64 high with 1px warm-200 divider; Regular row 992 wide: thumb 36×36 at x0, name 13/18 600, SKU 11/14 500 below, category, price, stock, status badge 84×22, actions eye/pencil/trash at right; Tablet row 688: same fields with columns fitted for the 132px action group | Hover/focus rows; title and SKU single-line ellipsis (`line-clamp-1`); row actions are three icon buttons with names `View <title>`, `Edit <title>` and `Delete <title>`; no row click navigation; table density chosen by viewport (`≥1024` Regular, `768–1023` Tablet); column percentages `31/12/12.5/6.5/16.5/21.5` at md and `34.5/17/11.5/8/14/15` at lg keep the action cell unclipped (measured at 768/1280) |
| `ProductsCardGrid.tsx` + `ProductCard.tsx` | Card surface white radius 16 shadow sm, padding 16, min-height 234; image mat 120 high (width = card width − 32) radius 12 warm-50 at top; actions pill white 132×44 radius pill at top-right of mat containing three 44×44 icon buttons (eye, pencil and trash; `View <title>` / `Edit <title>` / `Delete <title>`); name 13/18 600 1-line; meta category 11/14 500 ink-400; price 15/22 700; status badge 84×22 bottom-right aligned with price row | Grid columns 3/2/1 as above; clicking eye/pencil/trash opens preview/edit/delete; card does not navigate; image mat reserves exact height (no CLS) |
| `ProductTableRow.tsx` phone layout | Row/Product card Surface white radius 16, 358×96, padding 6 top and bottom; thumb 56×56 radius 12 at x12 y14 (or initials 17/22 600); name/meta/price left column truncates against the 132px right column; right column 132px wide from the right edge: badge y6, stock text `{stock} in stock` y32, three 44×44 icon buttons (eye, pencil, trash) in one row at y48; divider not used | Only in `table` mode on phone; `cards` mode uses Card/Product full width; actions never overlap the stock line or text column (measured at 390) |
| `BadgeStock.tsx` | 84×22 badge radius 8, label 10/12 600 centred, tones: In stock green-100/green-500, Low stock amber-100/amber-500, Out of stock red-100/red-500, Neutral `Saving…`/`Status unknown` warm-50/ink-500. Placement follows design D-3: separate column in table, right side of phone row, bottom-right of card | Badge is independent; when the product is being updated it shows `Saving…` Neutral until settle |
| `ProductThumb.tsx` | 36×36 (tablet/desktop table), 56×56 (phone row) or card mat 120 high (radius 12) warm-50 box. When `thumbnail` is non-empty and loads, render `next/image` with `fill`, `object-cover`, `alt=""`, `sizes` matching the box, and `onError` switching to fallback; otherwise render initials from R7A at 11/14 600 (row) or 24/30 700 (card) in ink-400 | Missing/empty URL or image load error always falls back to initials; initials never fetch; image box reserves dimensions |
| `ProductsPagination.tsx` | Desktop/tablet Full 64px row: Range left 12/16 500 ink-500; page buttons 32×32 with active ink-950 bg white label, inactive ink-500; Prev/Next 32×32; screen Mode Single when totalPages=1 with muted arrows; phone Compact 56px with 44×44 page targets. Adaptive window algorithm: `totalPages ≤ 5` → all pages; otherwise always 1 and last, current ±1, ellipsis where gaps >1; e.g. page 1 of 17 → `1 2 3 … 17`; page 5 → `1 … 4 5 6 … 17`. Prev disabled at 1, Next disabled at last | Range string uses en dash `{start}–{end} of {total}`; pager is always mounted at the results bottom. Enabled only for loaded non-empty results; during loading it keeps the last committed range with controls disabled, on empty it shows `0–0 of 0`, on error it keeps the last range disabled. Prev/Next have `aria-label="Previous page"/"Next page"` and all page buttons have `aria-current="page"` on the active page; page clicks dispatch `setPage` and the URL mirror pushes |
| `ProductsEmptyState.tsx` | Centered Empty/State panel: 64×64 warm-50 circle with search glyph ink-400, title 20/26 700 `No products match`, body 13/18 ink-500 `Try a different search, or clear the filters to see all products.`, Primary `Clear filters` | Pagination stays mounted disabled; Clear filters dispatches `clearFilters()`; the URL mirror pushes `/products?page=1` |
| `ProductsErrorState.tsx` | Same panel layout: alert icon, title `Couldn't load products`, body `Check your connection and try again.`, Primary `Retry` | `role="alert"`; Retry calls active query refetch |
| `CategoryErrorInline.tsx` | Inline line near category control: `Couldn't load categories` + link-style `Retry` 13/18 600 coral-600 | Independent from list error; Retry refetches categories only |
| `ProductsToastViewport.tsx` | Fixed bottom-center, width 342px, 16px above bottom; error dark `ink-950` bg radius 16 shadow lg: alert circle Danger/500 `!`, title white 13/18 600, body ink-300 11/14 500, Secondary `Retry` button; success same dark shell with green check circle, no action; one visible toast at a time from the FIFO queue | `role="alert"` for error, `role="status"` for success; auto-dismiss 8s error / 4s success; Retry dismisses that toast and re-runs its mutation; the next queued toast appears only after the current dismisses, retries or expires; timers cleared on unmount |
| `EditProductDialog.tsx`, `EditProductStepper.tsx`, `EditProductForm.tsx`, `EditProductReview.tsx`, `EditProduct/Step*.tsx` | Dialog/sheet shell heading `Edit product`; subtitle `<sku> - <category name> - step N of 4` (dialog) / `Step N of 4` + SKU line (sheet); Stepper horizontal 720×28 at ≥768 (numbered circles 28×28, completed check, labels 12/16) or compact 358×30 progress track with `Step N of 4` label above the track at phone; white card padding 24 (form 976 wide) radius 16; fields per §8.6; actions outside card, right-aligned at ≥768, full-width stacked at 390: Step 1 Cancel + Continue; Step 2 Back + Continue; Step 3 Back + Review; Step 4 Back + Save changes. Review three cards with Edit ghost links; Card/Variations uses sunken column list (VARIATION · SKU CODE · EXTRA PRICE); at phone each Review card is full width 358 with label above value and variations stack as full-width rows | Focus trap; Escape/X closes without save; validation and dirty state via RHF; form state lives inside dialog/mounted instance (kept while moving steps); no draft persistence; prefilled from RTK cache only, zero `GET /products/{id}` |
| `ProductPreviewDialog.tsx` | Read-only `ModalDialog` shell heading `Product preview`, subtitle `<sku> - <category name>`, close button `Close product preview`, single scrolling body using shared review sections with no stepper/inputs/edit actions; same responsive dialog/sheet geometry and enter/exit animation as Edit | Server-origin product fetches fresh `GET /products/{id}` on every open; session-local renders cached row with zero HTTP; load failure shows toast `Couldn't load product` / `Check your connection and try again.` + Retry; Escape/X closes through the shared closing transition and restores eye trigger focus |
| `ConfirmDeleteDialog.tsx` | `<dialog>` white 342×196 radius 24 shadow lg, title 20/26 700 `Delete product?`, body 13/18 ink-500 `<title> will be removed from the directory. Past transactions keep their lines.`, actions Cancel (Quiet) + Delete (Danger) side-by-side 143px each; centered at all breakpoints (342 wide) | Focus trap; initial focus on Cancel; Escape/Cancel closes and restores trigger |

**Rows, cards and badges specifics:**

- `Badge/Stock` label mapping for fetched rows: `"In Stock"` → label `In stock` tone Success;
  `"Low Stock"` → `Low stock` tone Warning; `"Out of Stock"` → `Out of stock` tone Danger; any other or
  missing value → Neutral `Status unknown`. After an optimistic stock edit and until the next fetch,
  the badge is derived from the new stock using `0 → Out of Stock`, `1–12 → Low Stock`, `≥13 → In
  Stock`; the Neutral `Saving…` state overrides any tone while the PUT for that product is pending.
- Prices render with `formatPrice` (`$9.99`, `$1,199.00`); stock numbers in the table are plain
  numbers; phone rows show `{stock} in stock`; card meta shows the category display name (no SKU on
  cards); table and phone row meta show `Category · SKU`. Category labels use the API `name`; fallback
  to title-casing the slug only when categories are unavailable. Titles and SKUs use single-line
  truncation with ellipsis (the design notes a long title such as `Essence Mascara Lash Princess`
  against a 190px column at tablet and 1280). Row heights stay 64 for table and 96 for phone.
- View mode: default `table` everywhere; `table` on desktop/tablet is the multi-column table; `table`
  on phone is the Row/Product list; `cards` uses Card/Product grid. Toggle dispatches
  `setViewMode` only; never writes URL; reloading resets to table; no `localStorage` persistence.
- Phone filter drawer: right sheet `position: fixed; inset-y: 0; right: 0; width: min(342px, calc(100vw
  - 48px))`; scrim `ink-950` at 40% opacity; drawer surface white; accordion headers 48px high with
  current value label; section bodies with search field (categories) and list; Apply button sticky at
  bottom; max height list 250px with overflow-y auto; pending state local to the drawer.
- Category errors: if `getCategories` is in error, the category select stays operable when cached
  values exist; otherwise its menu shows the inline error and Retry. The selected slug in Redux
  filters is displayed as a title-cased fallback label and remains usable in the query plan because
  the category endpoint does not require the category list. No hidden state exists.
- The Topbar has no `New product` button, no rail/nav, no sidebar, no avatar. On wide it shows Brand
  (mark 32×32 with glyph + wordmark `Stockroom` 15/22 700) above title/subtitle; tablet and phone
  show only the `Products` title. Wide subtitle is `Product directory`.

### 8.5 UI state, feedback and copy

The Results region evaluates states in this order. The first matching row wins.

| # | Condition | Rendering | URL and recovery |
|---|---|---|---|
| 1 | Active list query `isFetching` (first load, Redux filter change, URL hydration, page change, Retry) | Twelve skeleton rows or cards that mirror the current table or grid layout. The grid or table container has `aria-busy="true"` and one `sr-only` `role="status"` child reading `Loading products...`. Pagination stays mounted with disabled controls. The toolbar keeps the committed values. | Redux filters and their URL mirror stay at the committed state. |
| 2 | `isError` and not fetching | `ProductsErrorState` with icon, title `Couldn't load products`, body `Check your connection and try again.`, and button `Retry`. The panel has `role="alert"`. | Toolbar, Redux filters and their URL mirror stay. `Retry` calls `refetch()` for the active query. No automatic retry. |
| 3 | `isSuccess`, `page > max(1, ceil(total / 12))` (including `total = 0` from an out-of-range page) | Keep twelve skeletons and disabled pagination while the clamp runs; dispatch `clampPage(maxPage)` with `replaceNextRef` and do not render the Empty state yet. | Redux page becomes `maxPage`; URL mirror replaces the page; the clamped query renders on success. |
| 4 | `isSuccess` and zero items | `ProductsEmptyState` with title `No products match`, body `Try a different search, or clear the filters to see all products.`, and button `Clear filters`. Pagination stays mounted disabled. | `Clear filters` dispatches `clearFilters()`; the URL mirror pushes `/products?page=1`. |
| 5 | `isSuccess` and at least one item | Table at 768px and wider, phone Row/Product list below 768px in `table` mode, or Card grid in `cards` mode. Pagination is enabled. | Redux filters and the canonical URL agree. |

Other state variants:

- **Categories loading:** the category menu shows three skeleton rows. The trigger shows `All categories` or the current slug label. No Retry is shown while loading.
- **Categories error:** the category control shows the inline line `Couldn't load categories` with a `Retry` button. If options are cached the select stays operable; otherwise the menu shows the error and Retry. The product list continues to load. A category slug in Redux filters and the URL mirror stays active and is shown as a title-cased slug label until categories resolve. An unknown slug is removed via `hydrateFromUrl` and `router.replace` once the category list loads.
- **Edit form:** the dialog opens pre-filled. A validation error shows inline messages and focuses the first invalid field without changing step. Final validation failure jumps to the first invalid step. While the PUT is pending, the dialog is closed and the affected row or card shows the Neutral badge `Saving...`; edit and delete buttons for that product are disabled until settle. Success shows a success toast. Failure rolls back and shows an error toast with Retry.
- **Delete:** the confirm dialog opens. Cancel or Escape closes it with no request. Confirm closes the dialog and removes the row optimistically. Success shows a success toast. Failure restores the row and shows an error toast with Retry.
- **View:** `table` is the default at every breakpoint. `cards` is toggled in Redux only. On a phone, `table` renders the Row/Product list and `cards` renders Card/Product tiles at 358px wide.
- **Unauthenticated and unauthorized:** not applicable in Phase 1 because there is no authentication or permission model (see section 3).

Exact copy strings (tests assert these words):

| Context | Copy |
|---|---|
| Wide Topbar subtitle | `Product directory` |
| Search placeholder | `Search products…` |
| Search clear button name | `Clear search` |
| Category trigger default | `All categories` |
| Category search placeholder | `Search categories…` |
| Sort trigger default | `Default` |
| Sort options | `Default`, `Price: low → high`, `Price: high → low`, `Name: A → Z`, `Name: Z → A`, `Rating: high → low` |
| Phone toolbar button | `Filters` |
| Drawer section headers | `Category`, `Sort by` |
| Drawer footer button | `Apply` |
| Empty state | `No products match`; `Try a different search, or clear the filters to see all products.`; `Clear filters` |
| List error | `Couldn't load products`; `Check your connection and try again.`; `Retry` |
| Category error | `Couldn't load categories`; `Retry` |
| Delete dialog | `Delete product?`; `{title} will be removed from the directory. Past transactions keep their lines.`; `Cancel`; `Delete` |
| Edit header | `Edit product`; `{sku} - {category name} - step {N} of 4` on the dialog; `Step {N} of 4` plus the SKU/category line on the sheet |
| Stepper labels | `Basic info`, `Pricing & stock`, `Shipping`, `Review` |
| Form actions | `Cancel`, `Continue`, `Back`, `Review`, `Save changes` |
| Variations actions | `Add variation`, `Remove variation` |
| Review cards | `1 - Basic information`, `2 - Pricing & variations`, `3 - Shipping & supplier`, `Edit` |
| Update success toast | `Product updated`; `{title} - {formatted price}` |
| Update error toast | `Couldn't update product`; `Rolled back to the previous values.`; `Retry` |
| Delete success toast | `Product deleted`; `{title} removed from the directory.` |
| Delete error toast | `Couldn't delete product`; `Rolled back to the previous list.`; `Retry` |
| Badge labels | `In stock`, `Low stock`, `Out of stock`, `Saving…`, `Status unknown` |

### 8.6 Edit form fields and validation

The form uses React Hook Form with default values from the cached product through
`edit-product-defaults.ts`. Validation comes from one Yup schema in `edit-product-schema.ts`.
Step 1 `Continue` validates only step-1 fields; Step 2 `Continue` validates step 2; Step 3 `Review`
validates step 3; Step 4 `Save changes` validates the whole schema. Invalid fields set `aria-invalid`
and link the error with `aria-describedby`. Error text replaces the hint line, so the field keeps its
reserved 86px height. Focus moves to the first invalid control. `Back` never validates. Values remain
in the form while the dialog stays mounted. Cancel, X and Escape close the dialog and discard unsaved
changes immediately; Phase 1 shows no discard confirmation and keeps no draft because draft
save/resume is out of scope (Feature 2).

**Step 1 - Basic info.** At 1024px dialog width the card inner width is 976px: Product title is full
width; Brand and Category are two 476px columns; Description is a full-width textarea.

| Field | Control | Label and hint | Rules and error messages |
|---|---|---|---|
| Product title | text input | `Product title`; hint `3–100 characters` | Required, trimmed, 3–100 characters. Errors: `Title is required`; `Title must be at least 3 characters`; `Title must be at most 100 characters` |
| Brand | text input | `Brand` | Required, trimmed, 1–60 characters. Errors: `Brand is required`; `Brand must be at most 60 characters` |
| Category | searchable select | `Category`; placeholder `Select a category` | Required slug from `GET /products/categories`. Error: `Select a category`. The menu has no `All categories` row. If categories fail, the select is disabled with the inline error and Retry while the current category stays displayed. |
| Description | textarea | `Description`; hint `Minimum 20 characters` | Required, trimmed, 20–2000 characters. Errors: `Description is required`; `Description must be at least 20 characters`; `Description must be at most 2000 characters` |

**Step 2 - Pricing & stock.** Base price, Stock quantity and Discount sit in three equal 309px
columns. Variations sit below in a second card.

| Field | Control | Label and hint | Rules and error messages |
|---|---|---|---|
| Base price | numeric input with `inputMode="decimal"` | `Base price`; hint `Required, greater than 0`; display with `$` | Required number greater than 0, at most 2 decimals. Errors: `Price must be greater than 0`; `Price can have at most 2 decimal places` |
| Stock quantity | numeric input with `inputMode="numeric"` | `Stock quantity`; hint `Whole number, 0 or more` | Required whole number, 0 or more. Error: `Stock quantity must be a whole number, 0 or more` |
| Discount (%) | optional numeric input | `Discount (%)`; hint `Optional, 0–99` | Blank becomes 0. Otherwise number 0–99, at most 2 decimals. Error: `Discount must be between 0 and 99` |
| Variations | `useFieldArray` rows with Color (190–220px), Size (160–180px), SKU code (374–400px), Extra price (164–200px) and a Remove icon button | Heading `Variations`; hint `One row per variation. SKU format: SKU-XXX-0000, duplicate codes are rejected.`; column heads `COLOR`, `SIZE`, `SKU CODE`, `EXTRA PRICE`; button `Add variation` | The array may be empty. Each row: Color required trimmed 1–30 (`Color is required`); Size required trimmed 1–20 (`Size is required`); SKU required matching `^SKU-[A-Z]{2,4}-[0-9]{4}$` (`Use SKU-XXX-0000`) and unique case-insensitively across rows (`Duplicate SKU code`); Extra price defaults to 0, number at least 0 with at most 2 decimals (`Extra price must be 0 or more`). Add appends a blank row at the end. Remove deletes that row. There is no reorder control. |

**Step 3 - Shipping.** Weight sits alone in the first 309px cell, followed by Width, Height and Depth
in a three-column row. The fragile checkbox is full width. Conditional fields exist only when it is
checked.

| Field | Control | Label and hint | Rules and error messages |
|---|---|---|---|
| Weight (kg) | numeric input | `Weight (kg)`; hint `Required, greater than 0` | Required, greater than 0. Error: `Weight must be greater than 0` |
| Width (cm) | numeric input | `Width (cm)`; hint `Required, greater than 0` | Required, greater than 0. Error: `Width must be greater than 0` |
| Height (cm) | numeric input | `Height (cm)`; hint `Required, greater than 0` | Required, greater than 0. Error: `Height must be greater than 0` |
| Depth (cm) | numeric input | `Depth (cm)`; hint `Required, greater than 0` | Required, greater than 0. Error: `Depth must be greater than 0` |
| Requires special fragile handling | checkbox | `Requires special fragile handling`; hint `Hazardous declaration and shipping notes become mandatory` | Boolean, defaults to the product value or false. Checking it reveals the special handling block. Unchecking hides it and clears its errors. |
| Hazardous material disclaimer | checkbox, shown only when fragile is on | `Hazardous material disclaimer`; hint `Required when special handling is on`; caption `SPECIAL HANDLING · REQUIRED BECAUSE FRAGILE IS CHECKED` | When fragile is on, must be checked. Error: `Hazardous material disclaimer must be checked` |
| Special shipping notes | textarea, shown only when fragile is on | `Special shipping notes`; hint `Minimum 10 characters` | When fragile is on, required trimmed 10–1000 characters. Errors: `Shipping notes are required`; `Shipping notes must be at least 10 characters`; `Shipping notes must be at most 1000 characters` |

When `requiresSpecialHandling` is false, neither conditional field appears in form values or in the
PUT payload. When true, both appear and are validated. The PUT sends
`hazardousMaterialDisclaimer: true` and the trimmed `specialShippingNotes` string.

**Step 4 - Review.** Three cards, each with a ghost `Edit` action that returns to that step without
losing values:

1. `1 - Basic information` shows title, brand, category and description.
2. `2 - Pricing & variations` shows price, stock, discount and the variations table, or the text
   `No variations` when the array is empty.
3. `3 - Shipping & supplier` shows weight, width, height, depth, fragile status and the conditional
   fields when present.

Bottom actions are `Back` and `Save changes` (no Continue on step 4). The dialog is 1024px wide at
768px and wider, centered with internal vertical scroll. At phone width it is a 390px sheet sliding
from the right, with the compact 358×30 stepper above the form and each review card stacked full
width with label above value. Form action buttons sit outside the card, right-aligned at 768px and
wider and stacked full-width at 390px.

### 8.7 Accessibility

Required implementation rules. They are checked by RTL keyboard tests and Playwright axe with only
the owner-approved contrast exception below:

- **Semantic elements first.** Use `<main>`, `<header>`, `<h1>`, `<table>`, `<thead>`, `<tbody>`,
  `<tr>`, `<th scope="col">`, `<td>`, `<button type="button">`, `<label>`, `<dialog>` and list
  elements where lists are lists. No clickable `div` or `span`. The phone Row/Product list is a
  semantic list, not a fake table.
- **Every input has a label and linked errors.** Field components wire `htmlFor`/`id`;
  `aria-describedby` points to hint and error ids; `aria-invalid` reflects the error. A placeholder
  is never the label. Checkbox labels are clickable. Conditional fields appear without stealing
  focus.
- **Focus management.** Native `<dialog>` `showModal()` traps focus inside the modal. Focus moves to
  the heading or first control; focus returns to the trigger (pencil, trash, Filters, clear search)
  on close. The route error boundary moves focus to its heading. After results load, focus stays
  where the operator put it. The drawer traps focus and closes on Escape or backdrop click. Never
  use `outline: none` without a `:focus-visible` replacement: 2px coral-500 outline with 2px offset
  on interactive controls, and a 2px coral ring on inputs.
- **Keyboard paths.** Search: Tab to the field, type, then Tab to clear; Enter or Space activates
  clear. Category select: Enter or Space opens the menu, Up/Down moves the active option, Enter
  selects, Escape closes and returns focus to the trigger, Home/End jump, and typing in the menu
  search narrows options. Sort select uses the same listbox/option keyboard model with `aria-selected`. View toggle uses
  two buttons with `aria-pressed` (or a radio group) and Space/Enter. Pagination buttons and arrows
  follow DOM order; disabled arrows use the `disabled` attribute. Dialogs cycle focus with Tab,
  close on Escape, and reach every action. Form step actions are reachable in order and validation
  focus is announced.
- **Images and icons.** The product thumbnail is decorative beside its text name and uses `alt=""`.
  Initials tiles are `aria-hidden="true"`. Every icon-only button has an accessible name: `Edit
  <title>`, `Delete <title>`, `Clear search`, `Close dialog`, `Close filters`, `Previous page`, `Next
  page`, `Remove variation <n>`. Decorative icons inside text buttons are `aria-hidden="true"`.
- **Async status.** Skeleton containers have `aria-busy="true"` and one `role="status"` `sr-only`
  child. Each skeleton visual is `aria-hidden="true"` and uses `animate-pulse` with
  `motion-reduce:animate-none`. The error toast has `role="alert"`; the success toast has
  `role="status"`. Only one toast is in the live region at a time; queued toasts wait FIFO and each
  keeps its Retry callback until displayed. The active timer pauses on hover and focus-within so
  Retry is not dismissed while focused. The list error panel has `role="alert"`. The
  inline category error is text with a Retry button.
- **Keyboard-completable flow.** A keyboard-only pass must complete: search, filter, sort, paginate,
  view toggle, open Edit, step through, fail validation, fix it, save, observe toast, open Delete,
  cancel, confirm. No keyboard trap exists outside dialogs. Focus never lands on the inert
  background while a dialog is open.
- **Focus after removal.** When a delete confirmation or an edit that removes the product from the
  active category result closes, focus moves to the next row or card in DOM order, or to the
  `Products` H1 when none remains; focus never falls to `body`.
- **Contrast - approved exception C1B.** Measured with the exact design palette: `ink-950` on white
  and sunken is 16:1 or higher; `ink-500` on white is 6.61:1 and on sunken 6.16:1; `amber-500` on
  `amber-100` is 4.88:1; `red-500` on `red-100` is 4.68:1; `green-500` on `green-100` is 4.43:1;
  `ink-400` `#8F8F99` on white is 3.20:1, on sunken 2.99:1 and on canvas 2.91:1; `coral-600` on white
  is 4.52:1 but on `coral-100` is 3.97:1; `coral-500` on white is 3.48:1 and is used only for icons
  and checks where 3:1 applies. The owner chose C1B: keep all exact design hexes for the failing text
  pairs despite WCAG AA normal-text requirements. This is recorded in sections 9 and 13 and in
  `AGENTS.md` as an explicit override. Do not silently darken the tokens. Axe runs exclude only the
  affected contrast selectors; all other serious and critical violations must be zero.
- **Targets and spacing.** Icon-only buttons in rows and cards have 44x44px hit areas even when the
  glyph is 16px. Category and sort menu rows are 34px high at pointer widths and 44px in the phone drawer.
  Pagination buttons are 32x32px at pointer widths and 44x44px in the phone compact pager. No action overlaps
  a neighbouring hit area.
- **Reduced motion and zoom.** The skeleton pulse respects `prefers-reduced-motion`. The layout stays
  usable at 200% browser zoom: no horizontal page scroll at 390px and the toolbar reflows as
  designed.

### 8.8 Web Vitals, performance and bundle discipline

Primary metric this change is allowed to move: **CLS**. The route must keep CLS at or below 0.05,
with a hard ceiling of 0.1, on mobile emulation at 390px. Skeletons mirror the real grid with twelve
rows or cards of the same size. The image mat reserves 36x36, 56x56 or 120px height and `next/image fill` fills it, so images cause no layout shift.
Toasts and menus use fixed boxes.

| Metric | Target | Hard ceiling | How this route meets it |
|---|---|---|---|
| LCP | under 2.0s | 2.5s | The LCP candidate is the `Products` H1 rendered immediately by the server shell. No grid image preload. Inter uses `next/font` with `display: "swap"`. |
| INP | under 150ms | 200ms | Search uses a 300ms debounce. Only the directory is a client component. No blocking work. |
| CLS | under 0.05 | 0.1 | Twelve skeletons match the real layout. Image boxes reserve height. Hint and error lines keep field heights fixed. |
| Route first-load JS | under 170KB gzip | 250KB gzip | Small client boundary with RTK Query, RHF and Yup only. No UI or icon libraries. No analytics scripts. |

The client boundary starts at `ProductsDirectory`. RTK Query caches categories for the session and
the active list by exact args. Categories and the list query start together. The 300ms timer lives in
`use-search-input.ts`. There are no third-party scripts. Check route size with `npm run build` and
run Lighthouse in incognito at 390x844 and 1280x800 before claiming a budget result. A green build
does not prove field vitals.

## 9. Cross-cutting

### 9.1 Dependencies

This is a new project; no existing dependency can be reused.

Production dependencies:

| Package | Requirement it serves |
|---|---|
| `next`, `react`, `react-dom` | Techstack Framework row: React 19 and Next.js 16 App Router |
| `@reduxjs/toolkit`, `react-redux` | Techstack Global State and API Layer rows; owner override 18A. RTK Query ships in `@reduxjs/toolkit`; `react-redux` provides Provider and typed hooks. |
| `react-hook-form`, `@hookform/resolvers`, `yup` | Techstack Form Management row: RHF + Yup through `@hookform/resolvers/yup` for the Edit form and `useFieldArray`. |
| `clsx`, `tailwind-merge` | The convention-required `cn()` for conditional classes. |

Dev dependencies:

| Package | Requirement it serves |
|---|---|
| `tailwindcss`, `@tailwindcss/postcss`, `postcss` | Techstack Styling row and Tailwind v4 `@theme` |
| `typescript`, `@types/node`, `@types/react`, `@types/react-dom` | Techstack Type System row: strict TypeScript and framework types |
| `eslint`, `@eslint/js`, `eslint-config-next`, `@next/eslint-plugin-next`, `typescript-eslint`, `eslint-plugin-import-x`, `eslint-import-resolver-typescript`, `eslint-plugin-jsx-a11y`, `eslint-plugin-react-hooks`, `eslint-config-prettier`, `globals`, `prettier`, `prettier-plugin-tailwindcss` | Lint, import boundaries, accessibility lint and formatting |
| `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/user-event`, `@testing-library/jest-dom`, `msw` | Techstack Testing row and `quality-gates` section Testing: unit and RTL integration with MSW network mocks |
| `@playwright/test`, `@axe-core/playwright` | `quality-gates` section Testing and `routing-errors-and-a11y` section Accessibility: e2e smoke and axe |

No icon library, component library, toast library, debounce package, Axios or chart library is added.
The package manager is npm with `package-lock.json` committed; run `npm ci` in CI and on Vercel.
Node.js uses the runtime supported by Vercel for Next.js 16; declare `engines.node >= 22` in
`package.json`.

`package.json` scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `format:check`, `test`,
`test:e2e`, `verify:security`, `verify`. `verify` runs `lint && typecheck && format:check && test &&
build && verify:security`. `verify:security` runs the convention secret grep, CSP header test and
npm audit gate. `.prettierrc` sets `printWidth: 100`, `singleAttributePerLine: true` and
`prettier-plugin-tailwindcss`. `tsconfig.json` sets `strict`, `noImplicitAny`,
`noUncheckedIndexedAccess` and `noImplicitOverride` to true.

### 9.2 Secrets and configuration

No secret, API key, token, cookie or environment variable is required. DummyJSON is public and the
base URL is the constant `API_BASE_URL = "https://dummyjson.com"` in
`src/constants/inventory.ts`. No environment variable contains a secret. There is no `.env` file;
`.env*` stays in `.gitignore` as a precaution. CSP allows connections only to `https://dummyjson.com`
and images only from `https://cdn.dummyjson.com`. `next.config.ts` configures `images.remotePatterns`
for `https://cdn.dummyjson.com` and sets `dangerouslyAllowSVG` to `false`.

### 9.3 Security headers and CSP

`src/proxy.ts` runs on every request. It creates a fresh base64 nonce, sets the request
`Content-Security-Policy` header, forwards it through `NextResponse.next` with the request headers,
and mirrors the same CSP plus baseline headers on the response. The production policy is:
- `default-src 'self'`
- `script-src 'self' 'nonce-<nonce>' 'strict-dynamic'`
- `style-src 'self' 'unsafe-inline'`
- `img-src 'self' data: https://cdn.dummyjson.com`
- `connect-src 'self' https://dummyjson.com`
- `font-src 'self'`
- `object-src 'none'`
- `base-uri 'self'`
- `form-action 'self'`
- `frame-ancestors 'none'`

Response headers also include `Strict-Transport-Security`,
`X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`.

Development adds `'unsafe-eval'` and the HMR WebSocket to `connect-src`. Production never contains
`'unsafe-inline'` beside the nonce in `script-src`, and never contains `'unsafe-eval'`. The root
layout exports `dynamic = "force-dynamic"` so request-time HTML receives the nonce. Verify headers
with `curl -sI` on the deployed route for content-security-policy, strict-transport-security,
x-content-type-options and referrer-policy. There is no `dangerouslySetInnerHTML`, no user-supplied
href or src, no postMessage and no cookie. `next/image` validates the thumbnail host; any other URL
falls back to the initials tile.

### 9.4 PII classification

- Product id, title, description, brand, category, sku, price, stock, rating, weight, dimensions,
  availability status and thumbnail URL are public catalog data (non-PII). They are rendered per
  section 8, never logged, and the Product model keeps only the fields in section 6.
- Reviewer name, reviewer email and review text are PII. They exist in raw DummyJSON responses but
  are stripped by `transformResponse` before Redux. They are never rendered, logged or sent
  elsewhere.
- Search input is user-entered free text and is not collected as PII. It lives in Redux `filters.search` and the mirrored URL. It is
  not logged, not sent to analytics and not stored. React escapes it on render.
- Image URL is a public URL. The host allowlist is `https://cdn.dummyjson.com`; any other value falls back to the initials tile.
- IP address, device and location are not collected. There is no analytics, RUM, third-party script,
  cookie, localStorage or IndexedDB.

### 9.5 Rate limits

No client-side rate limiter and no server action exists. Traffic is limited by DummyJSON's public
service: one categories request per session, one list request per committed Redux filter change, one mutation per user
action, a 300ms search debounce and no automatic retries. HTTP 429 is handled like any other non-2xx
response: the list error panel or the mutation error toast with explicit Retry. The client never
auto-retries and never retries reads on focus or reconnect (`refetchOnFocus: false`,
`refetchOnReconnect: false`).

### 9.6 Observability

No analytics, RUM, session recorder or third-party script is added. In development, unexpected errors
log to `console.error` with only the endpoint name, HTTP status and normalised error kind. Search
text, product data, reviewer fields and response bodies are never logged. Tests assert the transform
strips reviews. No custom metric or trace pipeline exists in Phase 1. The performance budget is checked manually
and recorded in section 10. Security headers are verified with curl. The only deployment signal is
Vercel: the build must succeed and `/products?page=1` must return 200.

### 9.7 Performance budget

| Budget | Target | Hard ceiling | Check |
|---|---|---|---|
| CLS | under 0.05 | 0.1 | Lighthouse mobile at 390x844 |
| LCP | under 2.0s | 2.5s | Lighthouse mobile |
| INP | under 150ms | 200ms | Lighthouse mobile and manual interaction |
| Route first-load JS | under 170KB gzip | 250KB gzip | `next build` route size |
| List requests | one list request plus cached categories | - | MSW request count in integration tests |

Categories are cached for the session and the active list is cached by exact args. No mutation
refetch runs. Search waits 300ms before a request. There is no request waterfall.

## 10. Acceptance criteria

Verification uses Vitest, RTL and MSW unless another method is named.

1. Toolchain. npm ci, npm run lint, npm run typecheck, npm run format:check, npm run test, npm run build, npm run verify:security and npm run verify pass. tsconfig.json sets strict, noImplicitAny, noUncheckedIndexedAccess and noImplicitOverride to true. eslint.config.js is the flat ESLint config named by the convention. .prettierrc sets printWidth 100 and singleAttributePerLine true. No source file contains any or a non-null assertion.
2. Redirect. GET / returns HTTP 307 with location /products?page=1. Opening /products replaces the URL with /products?page=1 without adding a history entry.
3. URL restore. Opening /products?search=phone&category=smartphones&sort=price_desc&page=2 hydrates the Redux filters slice to { search: phone, category: smartphones, sort: price_desc, page: 2 }, restores all four controls and the matching list view, and leaves the URL equal to that canonical URL. Refresh keeps the view. Back and Forward restore earlier views by dispatching hydrateFromUrl.
4. URL cleanup. Unknown params, invalid sort and nonnumeric page are sanitised before hydration and removed with replace; an unknown category slug stays in Redux filters and the URL while categories load or fail and is dropped after categories resolve via `hydrateFromUrl({ ...filters, category: null })` and `router.replace`. The Redux filters slice contains the sanitised values and the URL becomes `/products?page=1` when defaults apply. No URL write happens from hydration echo.
5. Skeleton. With a delayed list response the Results region shows twelve skeletons. Its container has aria-busy set to true and one sr-only status reading Loading products... . No empty state appears and pagination stays mounted disabled while fetching.
6. Default list. On /products?page=1 exactly one GET /products?limit=12&skip=0 request runs. Twelve items render. The range reads 1-12 of 194. Prev is disabled and Next is enabled.
7. Search debounce. Typing phone sends no list request, no Redux dispatch and no URL write until 300 ms after the last keystroke. Then setSearch(phone) sets Redux filters.search=phone and page=1, the URL mirror pushes /products?search=phone&page=1, and exactly one GET /products/search?q=phone&limit=12&skip=0 runs. Rapid typing sends only the final query.
8. Search clear. Clicking Clear search dispatches setSearch(""), empties the input, sets Redux page=1 and the URL mirror pushes /products?page=1 immediately. Back restores phone in Redux filters and the input via hydrateFromUrl without a new navigation loop.
9. Combined fetches. Category+Sort, Search+Sort, Search+Category and Search+Category+Sort each issue one list request with limit=0 to the correct endpoint. None sends sortBy or order. The client filter, sort and slice produce the expected rows, count and range.
10. Categories. GET /products/categories runs once per session. The menu shows All categories plus 24 names. Choosing Smartphones dispatches setCategory(smartphones) in Redux, sets page=1, the URL mirror pushes category=smartphones&page=1, and the request uses the category endpoint with limit=12&skip=0. Choosing All categories dispatches setCategory(null) and removes category. Typing we shows five Womens categories.
11. Sort. The menu has Default, Price: low to high, Price: high to low, Name: A to Z, Name: Z to A and Rating: high to low. Choosing Price: high to low on page 2 dispatches setSort(price_desc), keeps Redux page=2, mirrors sort=price_desc in the URL, and requests /products?limit=12&skip=12&sortBy=price&order=desc. Name: Z to A sends sortBy=title&order=desc. Default dispatches setSort(null) and removes sort. An invalid sort is sanitised to null. An out-of-range page clamps in Redux and replaces the URL.
12. Pagination. Clicking page 2 dispatches setPage(2), mirrors page=2 in the URL, requests skip=12 and shows 13-24 of 194. Previous and Next are disabled at the ends. Page 5 of 17 shows 1 ... 4 5 6 ... 17. A deep link to page=99 hydrates page=99 then clampPage(17) replaces it with 17. Phone compact mode fits 358px.
13. Filter drawer. At 390px Filters opens a dialog named Filters. Staging category or sort changes no Redux filters, no URL and no request. Apply dispatches the changed category and/or sort actions once, mirrors the canonical URL, and resets page to 1 only when category changed. Close, Escape and backdrop discard pending values and return focus. Wider selects commit immediately by dispatching the Redux action.
14. View toggle. viewMode starts as table. Toggling changes only ui.viewMode and leaves URL and api cache unchanged. At 1024px and wider the table uses Regular density; at 768-1023 Tablet density; below 768 the list is Row/Product. Cards use 3, 2 and 1 columns. A new store starts at table. Nothing is written to storage.
15. Images. A valid https://cdn.dummyjson.com thumbnail renders next/image with alt="" inside the reserved box. Missing or empty thumbnail, another host, or an image error event shows the monogram. Examples: Essence Mascara Lash Princess -> EM; Apple iPhone 15 Pro -> AI; Apple -> AP.
16. Badges. Fetched In Stock shows In stock with success tone. Low Stock shows Low stock with warning tone. Out of Stock shows Out of stock with danger tone. Unknown shows Status unknown with neutral tone. A pending PUT shows Saving... neutral. After optimistic stock edit the tone uses 0 -> Out, 1-12 -> Low, 13 or more -> In. Success keeps that local status even if the echoed API status is stale.
17. Edit dialog. Clicking pencil opens the Edit product dialog at 768px and wider, or the sheet at 390px, pre-filled from cache. Focus is trapped. Escape and Cancel close without PUT, discard entered values with no confirmation, and return focus to pencil.
18. Edit validation. Step 1 invalid title Al, empty brand, empty category and short description show Title must be at least 3 characters, Brand is required, Select a category and Description must be at least 20 characters. Focus moves to the first invalid field and the step does not advance. Back keeps values. Step 2 rejects price 0, stock 1.5, discount 100, SKU SKU-RED-1 with Use SKU-XXX-0000, duplicate sku-red-1001 with Duplicate SKU code and extra price -1. Step 3 rejects weight 0. With fragile checked, an unchecked Hazardous material disclaimer shows Hazardous material disclaimer must be checked and notes Fragile. shows Shipping notes must be at least 10 characters. Unchecking fragile hides both and omits them from the payload.
19. Review and PUT body. Step 4 shows three cards with entered values and Edit links. Save changes sends one PUT /products/{id} with title, brand, category, description, price, stock, discountPercentage, variations, weight, dimensions, requiresSpecialHandling and, when fragile is checked, hazardousMaterialDisclaimer true and specialShippingNotes. When fragile is unchecked both keys are absent. No other request is sent.
20. Edit optimistic success. With a delayed handler, Save changes closes the dialog and the row immediately shows new values with a neutral Saving... badge. After 200 no GET or PUT runs. Values stay. A success toast shows Product updated with body {title} - {formatted price} and dismisses after 4 seconds. A product removed from a getProductsByCategory entry whose slug no longer matches is removed and that entry's total decrements; a title change never removes a row from search entries. Reload shows DummyJSON originals.
21. Edit failure and retry. With Math.random at 0.1 or an MSW 500, the row reverts to snapshot values, badge, order and total. A role=alert toast shows Couldn't update product and Rolled back to the previous values. with Retry and dismisses after 8 seconds. No refetch occurs. When Math.random returns 0.99, Retry sends one new PUT with the same body and shows the success toast. Retry is disabled while pending.
22. Delete confirmation. Trash opens a dialog titled Delete product? with body {title} will be removed from the directory. Past transactions keep their lines., buttons Cancel and Delete, and initial focus Cancel. Escape or Cancel closes with zero DELETE requests and restores focus to trash.
23. Delete optimistic success. With a delayed handler, Delete closes the dialog and removes the row before the response. Exactly one DELETE /products/{id} runs. After 200 the removal stays, no refetch runs, and a 4-second success toast shows Product deleted and {title} removed from the directory. Deleting the last row on page 2 dispatches clampPage(1), mirrors page=1 with replace and fetches it. Deleting the only row shows the empty state at /products?page=1. Refresh restores the original.
24. Delete failure and retry. With a simulated or 500 failure, the row returns at its original position with original total and range. A role=alert toast shows Couldn't delete product and Rolled back to the previous list. with Retry for 8 seconds. No refetch occurs. A successful Retry sends one new DELETE and removes the row with a success toast. No automatic retry.
25. Failure simulation scope. drawMutationFailure returns true for 0.199 and false for 0.2. PUT and DELETE call it before the network call on each attempt including Retry. Reads never call it. Failures normalise as simulated, http or network.
26. List error. A 500 or network failure shows Couldn't load products and Check your connection and try again. with Retry in a role=alert panel. No empty state appears and pagination stays mounted disabled. Toolbar, Redux filters and their URL mirror stay. Retry after the handler recovers renders the list. A failed search keeps the new URL and retries it.
27. Category error independence. When GET /products/categories fails while the list succeeds, the list renders. Couldn't load categories and Retry appear in the category control. A URL category=smartphones stays active in Redux filters and the URL mirror and shows Smartphones. A later category retry fills the menu and removes the error. No full-page error appears.
28. Empty and Clear filters. A zero-result search shows No products match, the body Try a different search, or clear the filters to see all products. and Clear filters, and disabled pagination. Clicking Clear filters dispatches clearFilters(), resetting Redux search to empty, category to null, sort to null and page to 1; the URL mirror pushes /products?page=1, empties the input, shows All categories and Default, and the default list renders with enabled pagination.
29. URL and store. A direct URL with all four params hydrates Redux filters to those values and renders matching controls and results. Refresh restores it. Back and Forward hydrate Redux with no navigation loop. getState() has filters { search, category, sort, page }, ui { viewMode }, and api cache; no duplicate filter storage exists. After every settled transition, Redux filters, the canonical URL and the RTK Query args agree.
30. Visual system. globals.css defines the exact palette hexes and role mapping in @theme. Components contain no raw hex. Inter loads through next/font. Spacing, radius, shadow, type and layout match section 8.4. The Topbar has Product directory and no New product button. The drawer is 342px wide with six sort options. Empty, error, edit and toast copy match section 8.5. Verify by code review and Playwright screenshots at 390, 768, 1280 and 1920.
31. Accessibility. Playwright axe on the directory, category menu, drawer, Edit dialog and Delete dialog reports only the owner-approved contrast exception from section 8.7 and zero other serious or critical violations. All icon buttons have names. The keyboard-only pass completes search, filter, sort, paginate, toggle, drawer Apply, Edit validation/save/cancel and Delete cancel/confirm. Skeletons have aria-busy and one sr-only status. Toasts use alert/status. Images use alt="". Focus-visible rings are present. Verify with Playwright, axe and manual pass.
32. PII stripping. After fetching products, Redux state and DOM contain no reviews, reviewerEmail or reviewerName. A unit test confirms transformResponse keeps only section 6 fields.
33. Security headers. curl -sI on the production URL shows content-security-policy with a nonce, strict-transport-security, x-content-type-options nosniff and referrer-policy. script-src has no unsafe-inline next to the nonce and no unsafe-eval.
34. Deployment and budgets. A public GitHub repo contains all source, tests and README. The Vercel production URL returns 200 for /products?page=1 and redirects / with 307. Lighthouse mobile at 390 reports CLS at or below 0.1 with target 0.05, LCP at or below 2.5s, and first-load route JS at or below 250KB gzip. The page requests only dummyjson.com for API and cdn.dummyjson.com for images.
35. No double write. While a PUT or DELETE attempt is pending no second mutation request fires. Each Retry click produces one request. Retry is disabled until the attempt resolves. Two rapid Retry clicks produce one request.
36. Global boundaries. A render failure below the root layout shows the route error panel with Try again; a root-layout failure shows src/app/global-error.tsx with its own html/body; an unmatched URL shows src/app/global-not-found.tsx with a link back to /products. None of these boundaries is used for RTK Query request errors.
37. 3-way sync. After every committed user action (debounced search, category or sort choice, drawer Apply, page change, Clear filters), Redux filters, the mirrored URL query string and the RTK Query request args/cache key agree, with exactly one URL write per action. Initial load, refresh, shared URL and Back/Forward hydrate Redux from the URL and leave URL, Redux and API args agreeing; a deep link sends exactly one list request with hydrated args and no default-args request first. Typing before the 300 ms debounce leaves Redux, URL and API unchanged. Verify via RTL store assertions and MSW request-arg assertions with fake timers.

38. Product preview (owner 20A/21A/22A). Every action group renders eye, pencil, trash in that order with accessible names `View <title>`, `Edit <title>`, `Delete <title>` and 44×44 targets (132×44 group); row/card/phone layouts fit at 390/768/1280 without overflow or overlap. Eye opens `Product preview` dialog immediately with sku/category subtitle or skeleton, all review fields in one scroll view, no stepper/inputs/Edit/Save/Cancel, focus heading, Escape/X close restoring eye focus; server-origin first open on cache miss shows `aria-busy` review-shaped skeleton (`Loading product preview...`) then fresh `GET /products/{id}` values; reopen in-session is a cache hit with zero GET/no skeleton; session-local preview shows cached values immediately with zero HTTP; closing during load ignores late responses; cache-miss failure closes the loading dialog, shows `Couldn't load product` / `Check your connection and try again.` toast with Retry, and Retry reopens immediately with skeleton. Edit flow remains cache-prefilled and sends zero GET; save patches an existing `getProduct` detail cache entry with rollback/Retry but never seeds a missing entry (edit A → preview shows updated detail without GET; edit B → preview cache-miss fetch); successful server-origin edits record an in-memory `sessionEdits` overlay and every preview read (fresh fetched response or cached detail hit) shows `{ ...serverProduct, ...sessionEdit }`, so edited B's preview matches the list despite fetching server data (failed/rolled-back edits do not record; Retry success records); no PUT/DELETE from preview.

## 11. Test plan

### Unit tests (Vitest, next to the code they cover)

- `url-params.test.ts`: canonical order `search, category, sort, page`; `page` always present; trim; invalid sort removal; extra param removal; page parse and clamp; category validation with and without slugs.
- `query-plan.test.ts`: one test per row of the section 5.3 table, including sort mapping and exact `limit`, `skip`, `sortBy`, `order` args. Assert no `sortBy` or `order` for search and category endpoints.
- `pagination.test.ts`: window for at most 5 pages, page 1 of 17, page 5 of 17, page 17 of 17; range strings; prev and next disabled states.
- `monogram.test.ts`: first letters of the first two words; numeric tokens skipped; single word uses two letters; uppercase output.
- `availability.test.ts`: API string mapping; unknown or missing maps to neutral; stock thresholds 0, 1, 12, 13.
- `edit-product-schema.test.ts`: every validation rule and message from section 8.6. Fragile on and off; variation SKU pattern; duplicate SKU across rows case-insensitive; empty variations valid.
- `simulated-failure.test.ts`: 0.199 returns true; 0.2 returns false; error normalisation for http, network and simulated.
- `filters-slice.test.ts`: initial `{ search: "", category: null, sort: null, page: 1 }`; `setSearch` trims and resets page 1; `setCategory` resets page 1 only on change; `setSort` keeps page; `setPage` positive; `clampPage` lowers only when needed; `clearFilters` resets all four; `hydrateFromUrl` replaces only when different and never writes side effects.
- `ui-slice.test.ts`: initial `viewMode` is `table`; `setViewMode` updates only that field.
- `cache-patch.test.ts`: update changes values in place in `getProducts` and `searchProducts` entries and keeps their totals; removes a row and decrements total only when a `getProductsByCategory` entry slug differs from the edited category; never re-evaluates search membership; a `searchProducts` `limit=0` array is filtered by the category selector, not mutated; applies all patches; undo restores all patches; delete patch removes and decrements total; undo restores.

### Integration tests (Vitest + RTL + MSW)

- Initial load: delayed handler shows twelve skeletons and the sr-only status; results replace them; no empty state while loading.
- State precedence: list error, empty and success never show together; category error leaves the list usable.
- URL deep link and actions: all four params hydrate Redux filters and restore controls and results; canonical replace; Back and Forward hydrate Redux; URL mirror writes once per user action; no hydration echo or navigation loop.
- Search: 300ms debounce with fake timers; Redux filters.search, URL and request stay unchanged until debounce; only one request after rapid typing; clear dispatch sets page 1 immediately; empty search; URL hydration syncs the input.
- Fetch matrix: each combined case sends the exact endpoint and args; the client filter, sort and slice produce the expected rows, total and range.
- Categories: fetched once; searchable menu; `we` filters the five Womens categories; loading and error states; selected slug shown by name.
- Sort: all six options; Default removes `sort`; sort keeps page; clamp on smaller total; invalid sort dropped.
- Pagination: page click, arrows, disabled ends; adaptive window, deep-link clamp, phone compact mode.
- Drawer: phone pending state, Apply, Close, Escape, backdrop, focus return; no Redux dispatch, URL write or request before Apply; Apply dispatches filter changes and the mirror writes once.
- Edit form: prefill; each step error; first invalid focus; conditional fragile fields; add and remove variation; duplicate SKU; review cards; focus trap and restore; Escape cancel without PUT; Edit remains cache-prefilled with zero `GET /products/{id}`.
- Preview dialog: server-origin cache-miss click opens the dialog immediately with `aria-busy` review skeleton, then swaps to the returned product in all three read-only review sections with no stepper/Edit buttons; second open of the same product uses cached detail with zero GET and no skeleton; edit save patches existing cached detail optimistically with rollback/Retry (edit A → preview updates without GET) and never creates a detail entry when absent (edit B → preview fetches with skeleton); successful server-origin edit records session overlay and every preview read merges server data with session values so edit B preview matches the list and reopen B remains overlaid on cache hits; failed/rollback edits do not overlap and Retry success overlays; session-local preview renders cache with zero GET and no skeleton; closing while loading ignores a late response; cache-miss failed GET closes the loading dialog and shows toast, and Retry reopens immediately with skeleton before recovery; Escape/close restores eye-trigger focus.
- Action layout: eye, pencil, trash order and names; 132×44 group fits table at 768/1280, card pill, and phone 390 right column without overflow or stock/text overlap.
- Edit mutation: optimistic update before response; `Saving...` badge; success toast and 4s timer; no request after settle; rollback on server error and on simulated failure; Retry with fresh draw; Retry disabled while pending; one request per attempt; product leaving the active list is removed
- Delete mutation: dialog focus and copy; optimistic removal before response; success toast; rollback on failure; Retry; page clamp; empty state when the only remaining row is deleted; no refetch.
- Images: valid thumbnail uses next/image in the reserved box; missing URL, foreign host and image error show the monogram.
- PII: transformed products omit reviews, reviewerName and reviewerEmail from Redux and DOM.
- Store shape: `getState()` has `filters` with exactly `{ search, category, sort, page }`, `ui` with `viewMode` only, and `api` cache; no duplicate filter state.
- 3-way sync: after every committed action (search debounce, category, sort, drawer Apply, page, Clear filters), Redux filters, URL mirror and RTK Query request args/cache key agree with one URL write; direct URL/refresh/Back/Forward hydrate Redux; no loop; typing before debounce touches none of the three layers.
- Texts are queried by role, label or accessible name first; test id only if no accessible handle exists. No snapshots of whole trees.

### Contract tests with MSW

- Fixtures in `src/testing/fixtures/products.ts` and `categories.ts` match live DummyJSON shapes recorded on 2026-12-16: 24 categories, product fields in section 6 including `reviews` in raw responses, `availabilityStatus`, `thumbnail`, dimensions and meta fields.
- Handlers live in `src/testing/msw/handlers.ts`; tests assert request URLs and bodies directly. A helper rejects unexpected requests, including any `sortBy` on search or category in client-side cases.
- Response transform tests assert only section 6 fields survive and that review PII never reaches the Redux state.
- The contract tests assert the 200 page shape, unknown category empty 200, GET `/products/{id}` 200 raw product / 404 for unknown id, and 404 for missing product PUT and DELETE, and non-2xx handling for 400, 429, 500, 502, 503 and 504.

### Playwright e2e and axe (chromium, intercepting DummyJSON with fixtures)

- `e2e/inventory-browse.spec.ts`: at 390 and 1280 widths, open `/`, verify redirect, load the default list, type search, choose category, sort, page, toggle view, run axe. Attach an axe check to the page.
- `e2e/inventory-edit.spec.ts`: open Edit from a row and card, fail validation, fix the fields, save with a delayed success response and again with a forced simulated failure (set `Math.random` with `addInitScript`), assert optimistic row, rollback toast and Retry, run axe on the dialog.
- `e2e/inventory-delete.spec.ts`: cancel delete, confirm delete success with delayed response, then forced failure and Retry, assert row restore, page clamp, focus return, axe on the dialog.
- Every e2e file includes an axe assertion on its active viewport. Axe excludes only the owner-approved contrast selectors from section 8.7; all other serious and critical violations fail the test.
- No test uses the real network. Tests intercept `https://dummyjson.com/**` and `https://cdn.dummyjson.com/**` with deterministic fixtures. Playwright sets `Math.random` through `addInitScript` for deterministic success (0.99) and failure (0.01).

### Manual verification (run before first deploy and before approval)

1. `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.
2. `npm run dev`; open `/`, confirm `/products?page=1`; check 390, 768, 1280 and 1920 widths.
3. Type search in `phone`, confirm 300ms calm and shared URL; open category menu, type `we`, choose a category; choose each sort option; click pages; toggle cards.
4. Open Edit; check every step; trigger each validation error; tick fragile; fill notes; save; watch optimistic update; confirm `Saving...`, success toast and disappearance after 4 seconds.
5. Confirm delete; cancel first; confirm; watch optimistic removal; verify delete failure by repeating the mutation until the 20% toast appears, then check the error toast, click Retry, verify restore and then success. Do not alter the 20% rate to make manual testing easier.
6. Keyboard pass with Tab, Shift+Tab, Enter, Space, Escape, arrows in menus and the drawer; also test a browser devtools network offline for the list error and category error.
7. Lighthouse mobile at 390x844 and 1280x800: record CLS, LCP, route JS gzip. Confirm no requests to hosts other than dummyjson.com and cdn.dummyjson.com.

### Cases not applicable in Phase 1

- **Cross-tenant read attempt:** not applicable. There is no authentication, tenancy or private dataset; every visitor reads the same public DummyJSON catalog.
- **Expired session:** not applicable. There is no session, login or token.
- **Unauthorized UI:** not applicable. There is no role or permission model; section 3 defines the single anonymous operator.
- **Retry double-write risk** is covered by criteria 35 and the edit and delete failure tests.

## 12. Task breakdown

Every task is independently mergeable and reviewable. Each task ships with its own unit or
integration tests, passes `lint`, `typecheck` and `test`, and references the acceptance criteria it
completes. No task is "implement the feature".

| # | Task | Files touched | Acceptance criteria | Depends on |
|---|---|---|---|---|
| 1 | Scaffold the repo, tooling, design tokens, proxy and shared primitives | `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.js`, `.prettierrc`, `postcss.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `.gitignore`, `src/app/globals.css`, `src/app/layout.tsx`, `src/proxy.ts`, `src/lib/cn.ts`, `src/app/products/_components/ui/Button.tsx`, `Icon.tsx`, `Badge.tsx`, `Toast.tsx`, `ModalDialog.tsx`, `SegmentedView.tsx`, `FieldInput.tsx`, `FieldTextarea.tsx`, `FieldSelect.tsx`, `FieldCheckbox.tsx`, `SkeletonText.tsx`, `SkeletonImage.tsx`, `SkeletonAvatar.tsx`, `SkeletonButton.tsx`, `README.md`, `AGENTS.md` (including the owner-approved C1B contrast exception) | AC1, AC30 (partial), AC33 (headers), AC34 (build only) | none |
| 2 | Add domain types, constants and pure helpers | `src/types/product.types.ts`, `src/constants/inventory.ts`, `src/lib/format-price.ts`, `src/app/products/_lib/monogram.ts`, `availability.ts`, `pagination.ts` plus `*.test.ts` beside each | AC13 (monogram unit), AC16 (availability unit), AC12 (window unit), plus units used by AC5-AC11 | 1 |
| 3 | Add the URL-parsing and query-plan pure modules | `src/app/products/_lib/url-params.ts`, `query-plan.ts` plus `*.test.ts` | AC4, AC9, AC11, AC29 (unit foundations) | 2 |
| 4 | Add the Redux store, filters slice and RTK Query read layer | `src/store/index.ts`, `StoreProvider.tsx`, `typed-hooks.ts`, `filters-slice.ts`, `ui-slice.ts`, `src/store/api/simulated-failure.ts`, `src/store/api/products-api.ts`, their tests | AC14 (view slice), AC29 (store shape), AC32 (transform strips PII), AC37 (filters slice and hydration/reducer units); read endpoints used by AC5-AC11 | 2, 3 |
| 5 | Add the route shell, redirect, Topbar and global boundaries | `src/app/page.tsx`, `src/app/error.tsx`, `src/app/not-found.tsx`, `src/app/global-error.tsx`, `src/app/global-not-found.tsx`, `src/app/products/page.tsx`, `src/app/products/loading.tsx`, `src/app/products/error.tsx`, `src/app/products/_components/ProductsTopbar.tsx`, `ProductsDirectory.tsx` (initial), `ProductsListSkeleton.tsx` | AC2, AC5 (initial skeleton timing), AC30 (Topbar), AC36 | 1, 4 |
| 6 | Add 3-way sync URL hook, debounced search, toolbar and view toggle | `src/app/products/_hooks/use-products-query-params.ts`, `use-search-input.ts`, `_components/SearchField.tsx`, `ProductsToolbar.tsx`, `ViewToggle.tsx`, plus tests (hydration, mirror, echo suppression, debounce dispatch, drawer and select actions) | AC3, AC4, AC6, AC7, AC8, AC14, AC29, AC37 (no loop) | 3, 4, 5 |
| 7 | Add the results read path: table, phone list, cards, pagination, empty/error states, thumbnail and badge | `_components/ProductsResults.tsx`, `ProductsTable.tsx`, `ProductsTableHead.tsx`, `ProductTableRow.tsx`, `ProductsCardGrid.tsx`, `ProductCard.tsx`, `ProductsPagination.tsx`, `ProductsEmptyState.tsx`, `ProductsErrorState.tsx`, `ProductThumb.tsx`, `BadgeStock.tsx`, plus tests and MSW handlers for list/categories | AC5, AC9, AC11 (page part), AC12, AC15, AC16, AC26, AC27, AC29 (state precedence) | 4, 6 |
| 8 | Add category and sort menus plus the phone filter drawer | `_components/CategorySelect.tsx`, `SortSelect.tsx`, `FilterDrawer.tsx`, `CategoryErrorInline.tsx`, plus tests | AC10, AC11, AC13, AC27 (category error), AC37 (controller actions) | 6, 7 |
| 9 | Add the Edit/Product form, validation, stepper, review and delete confirm dialog | `_components/EditProductDialog.tsx`, `EditProductStepper.tsx`, `EditProductForm.tsx`, `EditProductReview.tsx`, `EditProduct/StepBasicInfo.tsx`, `StepPricingStock.tsx`, `StepShipping.tsx`, `VariationsField.tsx`, `ConfirmDeleteDialog.tsx`, `_lib/edit-product-schema.ts`, `edit-product-defaults.ts`, plus tests | AC17, AC18, AC19 (body), AC22 | 1, 2, 4, 8 (category select reuse), 7 (actions) |
| 10 | Wire optimistic update and delete, cache patches, retry and toasts | `src/store/api/cache-patch.ts`, mutation additions in `products-api.ts`, `_hooks/use-toast-queue.ts`, `_components/ProductsToastViewport.tsx`, wiring in `ProductsDirectory.tsx`, plus tests | AC16 (saving badge), AC20, AC21, AC23, AC24, AC25, AC35 | 4, 7, 9 |
| 11 | Add the integration suite and fixtures; fix any gaps | `src/testing/setup.ts`, `render.tsx`, `msw/handlers.ts`, `msw/server.ts`, `fixtures/products.ts`, `fixtures/categories.ts`, route `*.test.tsx` for all flows | AC3-AC29, AC32, AC35, AC36, AC37 verification | 4-10 |
| 12 | Add Playwright e2e smoke, axe and performance checks | `e2e/inventory-browse.spec.ts`, `e2e/inventory-edit.spec.ts`, `e2e/inventory-delete.spec.ts`, `playwright.config.ts` updates | AC31, AC34 (budget measurements) | 11 |
| 13 | Deploy to Vercel and finish the README | GitHub repository setup, Vercel project link, `README.md` final, production verification notes; no source changes expected beyond `next.config.ts` image domains if needed | AC33, AC34 (URLs, repo), AC30 (production smoke) | 1-12 |

## 13. Review record

| Reviewer | Severity | Finding | Resolution |
|---|---|---|---|
| frontend-senior | Major | Component files were kebab-case and shared primitives were prematurely promoted to `src/components/ui`, contradicting the convention (React components PascalCase; start in route and promote on second consumer) | Resolved in §8.1 and §8.4: every component is PascalCase under `src/app/products/_components/`; shared primitives live in `src/app/products/_components/ui/` until a second consumer promotes them; hooks, store and pure files keep kebab-case |
| frontend-senior | Major | `Products` Toolbar was blocked behind Suspense, a toolbar skeleton replaced interactive controls, and `useSearchParams` sat inside a Suspense boundary against the loading-state convention | Resolved in §8.1 and §10: the dynamic page renders Topbar and ProductsDirectory directly; the toolbar renders immediately with committed Redux filter values; only Results shows the twelve-item skeleton; `loading.tsx` is only a route-transition fallback and no `ProductsToolbarSkeleton` exists |
| frontend-senior | Major | Loading used six skeletons while the real list renders twelve items, violating the 1:1 skeleton rule and the figcraft rule that the pager never disappears; hiding the pager also shifts layout and drops focus | Resolved in §4.1, §4.5, §8.4, §8.5, §10: twelve scene-accurate skeleton rows or cards at 64/96/234px; pagination is always mounted, disabled while loading/empty/error, and enabled only for loaded results; focus-preserving controls |
| frontend-senior | Major | Empty state depended on an extra `GET /products?limit=0` catalog-total request, contradicting AC6 and AC34 which allow one list request plus categories; body copy also named the total from a potentially stale cache | Resolved in §4.5, §5, §8.4, §10, §11: removed the catalog-total query and `catalogTotal`; body copy is `Try a different search, or clear the filters to see all products.`; AC6 and AC34 hold with exactly one list request |
| frontend-senior | Major | `cache-patch.ts` re-evaluated a search predicate locally while also keeping search results by server membership, and server-paginated pages could under-fill with inconsistent totals/ranges after delete | Resolved in §8.2: search membership is never re-evaluated locally; only `getProductsByCategory` removes rows when the edited category no longer matches its cached slug; server-paginated deletion does not backfill and range end is clamped to rendered count; session-local behavior is explicit |
| frontend-senior | Major | `keepUnusedDataFor: 300` dropped session-local edits after five minutes when a query was unused on a tab or view change, conflicting with the session-local no-refetch contract | Resolved in §8.2: `keepUnusedDataFor: 86400` applies to all endpoints; no catalog-total family override remains; edits survive tab switches |
| frontend-senior | Major | Toast queue held one active toast and could replace a failure Toast before the user reached its Retry, losing recovery for concurrent failures | Resolved in §8.1, §8.4, §8.7: FIFO queue renders one active toast at a time; a new toast waits behind the active one; each retains its own Retry callback and timer; timers pause on hover/focus |
| frontend-senior | Major | `hazardousMaterialDisclaimer` was specified as string in one section and boolean in another, making the PUT payload impossible to type | Resolved in §5.5, §6 and §8.6: boolean, present only when `requiresSpecialHandling` is true and always `true`; omitted when fragile is off |
| frontend-senior | Major | `src/app/global-error.tsx` and `src/app/global-not-found.tsx` were missing from the file plan and acceptance criteria; conventions require them for global boundaries | Resolved in §8.1, §10 AC36 and task 5: both files added with roles and tests |
| frontend-senior | Medium | Repo tooling omitted the full ESLint/Prettier/TypeScript contract: flat config name, TypeScript ESLint and import plugins, `format:check`, `verify:security`, `verify`, and `noUncheckedIndexedAccess`/`noImplicitOverride` | Resolved in §9.1, §10 AC1 and task 1: exact dependency list, `eslint.config.js`, `.prettierrc` settings, `package.json` scripts `lint`, `typecheck`, `format:check`, `test`, `test:e2e`, `verify:security`, `verify`, and both tsconfig flags |
| frontend-senior | Medium | Card action pill was `60×28` and labelled `inert` while its pencil/trash buttons were required to be interactive 44×44 targets; two targets cannot fit | Resolved in §8.4: the pill is `88×44` with two `44×44` icon buttons; removed `inert`; row/card actions keep accessible names |
| frontend-senior | Medium | Phone Row/Product action buttons at `x262–346` (84px) could not fit two 44×44 targets and overlapped the stock line; design coordinates conflicted | Resolved in §8.4 phone row: right column is 88px from x258; badge y6, stock text y32, two 44×44 action buttons y48–92 within the 96px row; name/meta truncate at w162; actions never overlap stock |
| frontend-senior | Medium | Focus after removal was undefined: deleting the focused row or an edit that removed a row from a category result left focus on `body` | Resolved in §8.7: focus moves to the next row or card in DOM order, or to the Products H1 when none remains; never `body` |
| frontend-senior | Medium | Dropdown and drawer ARIA contracts were incomplete (menu roles, combobox/listbox relationships, selected state, `aria-expanded`/`aria-controls`, keyboard model) | Resolved in §8.4 and §8.7: triggers expose `aria-haspopup="listbox"` and `aria-expanded`; menus are `role="listbox"` with `role="option"` and `aria-selected`; category search is `role="combobox"`; drawer accordions expose `aria-expanded`/`aria-controls`; keyboard covers Up/Down/Home/End/Enter/Escape and focus restore |
| frontend-senior | Medium | Closing a dirty 4-step Edit form was undefined; Escape/X/Cancel could silently discard fields with no spec decision | Resolved in §8.6 and §10 AC17: Phase 1 intentionally discards on Cancel/X/Escape with no confirmation and stores no draft; draft save/resume remains out of scope for Feature 2; the behaviour is now explicit |
| frontend-senior | Medium | Compact phone stepper details (30px progress track) and phone Review card/variations layout were unspecified | Resolved in §8.4 and §8.6: compact 358×30 progress track with `Step N of 4` label above; Review cards full width 358 with label above value; variations stack as full-width rows at phone |
| frontend-senior | Medium | Tap-target sizes conflicted with the 44px rule: category/sort menu rows were 34px and pagination buttons 32×32 at all breakpoints | Resolved in §8.4: 34px rows and 32×32 page controls remain only at pointer widths `≥768`; phone drawer rows are 44px and phone compact page targets are 44×44; ellipsis and desktop sizes match figcraft |
| frontend-senior | Low | Global `prefers-reduced-motion` reset was stated only as `motion-reduce` utilities, not in `globals.css` | Resolved in §8.1: `globals.css` now contains the global `@media (prefers-reduced-motion: reduce)` reset in addition to component `motion-reduce:animate-none` |
| frontend-senior | Low | `src/services/` reference had a corrupted word and §8.1 still mentioned Suspense around `useSearchParams` after the architecture change | Resolved in §8.1 and §8.2: server-render search-params availability is stated once; no Suspense claim remains; stale text corrected |
| frontend-senior | Verdict | Can Phase 1 ship alone without Feature 2 or Feature 3 work? | Yes. All Phase 1 flows use only Phase 1 routes, endpoints, components and state; `/products/new`, draft resume and the Topbar New product button remain explicitly out of scope; no later-phase dependency exists |
| frontend-senior | Major | Round-2 regression: §4.6 step 4 still re-evaluated a search/category predicate and §11 still described `cache-patch.test.ts` as `removes record when predicate no longer matches`, contradicting §8.2 and AC20 | Resolved in §4.6, §8.2 and §11: §4.6 now defers to §8.2 (in-place update; removal only for `getProductsByCategory` slug mismatch; search membership server-owned); cache-patch test description rewritten; duplicate "the the" removed |
| frontend-senior | Medium | Round-2 leftovers: §4.1 mermaid still showed a skeleton toolbar; §4.7 success branch still said `with no pager` | Resolved in §4.1 and §4.7: diagram shows static Topbar and toolbar with twelve-item list skeleton; zero result keeps pagination mounted disabled showing `0–0 of 0` |
| frontend-senior | Major | Round-2 ambiguity: §8.2 said `getProductsByCategory` entries with a differing slug remove rows, then blanket-said `limit=0` datasets never remove on category change | Resolved in §8.2: category removal applies to both server-paginated and `limit=0` `getProductsByCategory` entries; only `searchProducts` `limit=0` arrays rely on the client category selector; search membership is never evaluated locally |
| frontend-senior | Medium | Round-2 gap: `eslint-plugin-react-hooks` missing from devDependencies; select trigger lacked `aria-controls`; §8.7 tap-target text still said touch-equivalent spacing on phone | Resolved in §9.1, §8.4 and §8.7: react-hooks plugin added; trigger has `aria-controls`; menu rows 34px pointer / 44px phone drawer; pagination 32×32 pointer / 44×44 phone compact |
| frontend-senior | Low | Round-2 clarity: the un-backfilled server page range formula did not state that ordinal positions are not renumbered | Resolved in §8.2: range start stays `(page - 1) * 12 + 1`, end is `min(start + items.length - 1, total)`, ordinals are not renumbered after the gap |

| owner | Major | Requirement feature 1 item 2 requires search, category, sort and page to sync between Redux State, API Cache and Next.js URL query parameters; the earlier draft followed the flow doc's URL-only / UI-only Redux decision and did not keep filters in Redux | Owner chose C3C: Redux `filters` slice owns search/category/sort/page; URL is a bidirectional mirror hydrated on load/Back/Forward and pushed/replaced on Redux changes; RTK Query args/cache derive from the Redux filters; echo suppression and the `ready` hydration gate prevent loops and duplicate default-args requests. Updated §2, §4.1-4.5, §4.7-4.8, §5.1, §8.1-8.4, §10 AC3/4/7/8/10-13/23/26-29/37, §11, §12 and the flow-doc override row; requirement 2a now literally satisfied |
| frontend-senior | Major | Round-3 C3C review: §6 "Cache and state slices" table and intro listed only `api` and `ui`, omitting the new `filters` slice, contradicting §8.2, AC29 and §11 | Resolved in §6: intro now names Redux `filters` and `ui` slices plus RTK Query cache; table adds the `filters` row with shape, owner `src/store/filters-slice.ts`, memory-only, URL hydration on load/Back/Forward |
| frontend-senior | Medium | Round-3: §4.2 step 8 assigned Clear filters to URL hydration; under C3C Clear filters dispatches `clearFilters()` in Redux and the mirror pushes the URL | Resolved in §4.2 step 8: Browser Back/Forward uses `hydrateFromUrl`; Clear filters uses the Redux action and the mirror push; the resulting URL matches Redux so no hydration dispatch or loop occurs |
| frontend-senior | Medium | Round-3: §8.5 row 3 would render Empty on an out-of-range page that returns zero items before `clampPage` finishes, contradicting §4.1 step 5 and §4.5 step 4 | Resolved in §8.5: new precedence row 3 checks `isSuccess` with `page > max(1, ceil(total / 12))` (including `total = 0` out-of-range) and keeps skeletons/disabled pagination while `clampPage` and the clamped query run; empty and result rows renumbered to 4 and 5 |
| frontend-senior | Medium | Round-3: §10 AC4 said unknown category is sanitised before hydration, contradicting §4.1 step 3/§5.1/§8.3 where an unknown slug stays while categories load and drops after resolution | Resolved in §10 AC4: unknown slug stays in Redux filters and URL while categories load/fail and is dropped after categories resolve via `hydrateFromUrl({ ...filters, category: null })` plus `router.replace` |
| frontend-senior | Low | Round-3: §5.3 header `URL condition` and §5.4 header `URL sort` still imply URL is the fetch-plan input | Resolved in §5.3 and §5.4: headers are `Redux filter condition` and `Redux filters.sort`; `buildQueryPlan(filters)` remains the only source |
| frontend-senior | Low | Round-3: §9.4 said the search input lives only in the URL | Resolved in §9.4: search lives in Redux `filters.search` and the mirrored URL; still not logged, not sent to analytics and not stored elsewhere |
| frontend-senior | Low | Round-3: §4.3 step 4 said Apply preserves `search` and explicit `page`, conflicting with `setCategory` resetting page to 1 | Resolved in §4.3 step 4: preserve `search`; write explicit `page` as 1 when category changed and the current page when only sort changed |
| frontend-senior | Low | Round-3: §4.4 step 4 referenced `step 3's clamp`, a dangling cross-reference | Resolved in §4.4 step 4: refers to the clamp rule directly |
| frontend-senior | Low | Round-3: duplicate sentence in §8.2 after the `createAsyncThunk` note | Removed duplicate; §8.2 keeps one statement covering `filters` and `ui` state |
| frontend-senior | Low | Round-3: title/frontmatter still said `URL-driven search, filters, edit and delete` although URL is now a mirror | Resolved in frontmatter and H1: `Redux-URL synced search, filters, edit and delete` |
| frontend-senior | Verdict | Round-3 C3C verification: can Phase 1 ship alone without Feature 2/3? | Yes: no Feature 2/3 dependency; C3C revision is internally consistent after the resolved findings above |
| owner | Major | Public API Integration list specifies `PUT /products/{id}` for update while the implementation and Phase 1/2/3 specs used `PATCH /products/{id}` | Owner directed alignment on 2026-12-18: `updateProduct` now sends `PUT /products/{id}`; MSW/E2E mocks and tests updated; live probe showed `PUT /products/1` 200 sparse echo (no persistence) and `PUT /products/195` / `/products/99999` 404; optimistic cache patch naming, rollback, Retry and session-local no-HTTP behavior unchanged; README, AGENTS and specs 01–03 synced |
| owner | Major | Fetching `GET /products/{id}` inside the existing Edit dialog would overwrite session-saved optimistic edits because DummyJSON PUT is echo-only | Owner chose a separate read-only Product preview dialog instead (decision 20A): edit stays cache-prefilled with zero GET; new eye button (left of pencil, `View <title>`) opens a no-stepper preview of all create/edit fields; server-origin preview fetches fresh `GET /products/{id}` per open, session-local uses cache; failure uses existing error toast with Retry; 132×44 action group re-measured at 1280/768/390; specs, README, AGENTS and mocks synced |
| owner | Major | Preview refetched `GET /products/{id}` on every open and edit saves did not update cached detail, causing unnecessary requests and stale preview after an in-session edit | Owner directed RTK Query detail caching (decision 21A): fulfilled `getProduct` cache entry shows immediately with no GET/skeleton; cache miss fetches with skeleton; edit save patches existing detail cache optimistically with undo/Retry but never creates an absent entry; specs, README, AGENTS and cache-patch/product-preview tests synced |
| owner | Major | Editing server product B without detail cache caused preview cache-miss fetch to replace the optimistic row with server originals, mismatching the list | Owner directed session overlay (decision 22A): successful server-origin edits record optimistic product in in-memory `sessionEdits`; every preview read (fresh GET or cache hit) merges server data with overlay so session values win; edit B still fetches on cache miss; failed edits/rollbacks do not overlay, Retry success overlays; specs, README, AGENTS and slice/preview tests synced |

Convention overrides recorded in this phase (also written to the repo `AGENTS.md` in task 1):

| Override | Owner decision | Convention it replaces |
|---|---|---|
| Redux Toolkit + RTK Query on the client for `/products`; `filters` slice owns `search`/`category`/`sort`/`page`, `ui` slice owns `viewMode`, RTK Query cache lives in the same store | 18A + C3C | `components-and-state` §State Management and `data-fetching` §Server First/§Rules |
| Flow doc fixed decisions: URL is single source of truth, Redux UI-only, filters not duplicated in Redux | C3C | `Products-Flow-And-Rules.md` §2/§8 fixed decisions |
| Exact design hexes for text even where contrast is below 4.5:1 | C1B | `routing-errors-and-a11y` §Accessibility contrast rule |
| RTK Query cache lives in `src/store/api/` instead of `queries/` | 18A | `data-fetching` §Rules examples |
| One component per file: every `.tsx` component file exports exactly one React component; additional components (including skeletons) get their own `PascalCase.tsx` file; hooks own orchestration, `_lib/` owns pure derivations | Convention clarification, owner approved 2026-12-17 | Extends `structure-and-naming` §One Component Per File and `components-and-state` §Custom Hooks Extraction; no gbrain rule replaced |

No unresolved reviewer findings are present when this table has no `pending` rows.
