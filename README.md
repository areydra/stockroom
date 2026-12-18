# Stockroom

[Live Demo](https://stockroom-hazel.vercel.app/) ·
[GitHub Repository](https://github.com/areydra/stockroom)

Stockroom is a frontend-only product inventory directory powered by the public
[DummyJSON](https://dummyjson.com) API. It includes a searchable, sortable, paginated directory;
optimistic edit and delete flows with rollback; a four-step Product Wizard with autosaved drafts
and session-local creation; and a read-only Product preview dialog with RTK Query detail caching,
loading skeletons, and session-edit overlays.

> **Important — create, edit, and delete are session-local.** Every mutation lives only in browser
> memory (RTK Query cache + the in-memory `sessionEdits` overlay) and is lost on refresh. Refreshing
> the page resets every created, edited, or deleted product back to the original DummyJSON server
> data. This is intentional: DummyJSON's `POST /products/add`, `PUT /products/{id}` and
> `DELETE /products/{id}` endpoints are echo-only and do not persist mutations on their server, so
> Stockroom keeps mutations in memory to make optimistic flows and rollback reliable. The only data
> persisted across reloads is the `/products/new` wizard draft in `localStorage`.

## Contents

- [Quick start](#quick-start)
- [Screenshots](#screenshots)
- [Features](#features)
- [Flow demos](#flow-demos)
- [Architecture](#architecture)
  - [Stack](#stack)
  - [Project structure](#project-structure)
  - [Why ?page=1 is always in the URL](#why-page1-is-always-in-the-url)
  - [Why 12 products per page](#why-12-products-per-page)
- [Technical Rationale & Architecture Questions](#technical-rationale--architecture-questions)
  - [Race Condition Handling](#race-condition-handling--rapid-search-typing-with-async-requests)
  - [State Distribution Boundaries](#state-distribution-boundaries--redux-toolkit-rtk-query-cache-react-hook-form)
  - [Re-render Optimization](#re-render-optimization--dynamic-sku-variations-with-usefieldarray)
  - [Resilience Strategy](#resilience-strategy--optimistic-updates-and-rollback)
- [Data and API](#data-and-api)
  - [Session data lifecycle](#session-data-lifecycle)
- [Testing and quality](#testing-and-quality)
  - [Coverage report](#coverage-report)
  - [Why coverage is not 100%](#why-coverage-is-not-100)
- [Scripts](#scripts)
- [Security](#security)
- [Project docs and contributing](#project-docs-and-contributing)

## Quick start

### Prerequisites

- Node.js >= 22
- npm

### Install

```bash
npm install
```

For a clean deterministic install, use `npm ci` instead.

### Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The directory lives at `/products`; the
Product Wizard lives at `/products/new`.

### Run tests

```bash
npm run test
```

Other test commands:

```bash
npm run test:coverage   # unit/integration tests with v8 coverage thresholds
npm run test:e2e        # Playwright end-to-end tests; add -- --headed to watch
```

### Build and serve production

```bash
npm run build
npm run start
```

### Verify everything

```bash
npm run verify
```

`npm run verify` chains `lint`, `typecheck`, `format:check`, `test:coverage`, `build`, and
`verify:security`. See [Scripts](#scripts) for the full command reference.

## Screenshots

| Product directory                                                                                                                                                        | Product preview                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| ![Stockroom product directory with product table, filters and view toggle](https://raw.githubusercontent.com/areydra/stockroom/main/docs/assets/stockroom-directory.png) | ![Stockroom read-only Product preview dialog](https://raw.githubusercontent.com/areydra/stockroom/main/docs/assets/stockroom-preview.png) |

| New product wizard                                                                                                                | Edit product wizard                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| ![Stockroom New product wizard step 1](https://raw.githubusercontent.com/areydra/stockroom/main/docs/assets/stockroom-wizard.png) | ![Stockroom Edit product dialog step 2 with variations](https://raw.githubusercontent.com/areydra/stockroom/main/docs/assets/stockroom-edit.png) |

## Features

- **Product directory** — search, category filter, sort, pagination, table/card view modes,
  responsive phone rows, URL/Redux/RTK Query three-way sync, and empty/error/loading states.
- **Create product** — `/products/new` four-step wizard (Basic info → Pricing & stock → Shipping →
  Review), autosaved localStorage draft, Resume/Discard prompt, conditional fragile-handling
  fields, dynamic SKU variations with duplicate validation, and `POST /products/add` handoff.
- **Edit & delete** — cache-prefilled Edit dialog with optimistic updates, simulated-failure
  handling, rollback, Retry, and delete confirmation; server-origin changes use `PUT`/`DELETE` and
  session-local rows stay in memory with zero HTTP. All edits and deletes are session-local and
  disappear on refresh (DummyJSON does not persist writes server-side).
- **Product preview** — read-only review dialog opened from the eye action, with detail caching,
  immediate loading skeleton on cache miss, in-memory session-edit overlay, shared sheet/dialog
  animations, Escape/X close and focus restoration.
- **Session-local products** — created rows get derived `CAT-BRD-TITLE-NNN` SKUs and overlay into
  search, category and sort; create/edit/delete mutations run on the RTK Query cache and in-memory
  `sessionEdits` overlay only, so refreshing returns the original DummyJSON server data.
- **Quality gates** — strict TypeScript, ESLint, Prettier, Vitest + React Testing Library + MSW,
  Playwright + axe, v8 coverage thresholds, production build, CSP/security header check and npm
  audit.

## Flow demos

Each flow below has a GIF preview and a linked Mermaid sequence diagram source.

### Browse — search, category filter, sort, pagination, Cards/Table views

![Stockroom browse flow — search, category filter, sort, pagination, Cards/Table views](https://raw.githubusercontent.com/areydra/stockroom/main/docs/assets/flow-01-browse-filters-pagination-views.gif)

[Open sequence diagram (.mmd)](https://github.com/areydra/stockroom/blob/main/docs/flow-01-browse-filters-pagination-views.mmd)

### Product preview + API Network Log — detail GET once per product

![Stockroom preview flow with API Network Log showing one detail GET per product](https://raw.githubusercontent.com/areydra/stockroom/main/docs/assets/flow-02-preview-network-detail-once.gif)

[Open sequence diagram (.mmd)](https://github.com/areydra/stockroom/blob/main/docs/flow-02-preview-network-detail-once.mmd)

### Edit flow — success, failure, Retry success

![Stockroom edit flow — edit success, then failure with Retry and success](https://raw.githubusercontent.com/areydra/stockroom/main/docs/assets/flow-03-product-edit-to-list.gif)

[Open sequence diagram (.mmd)](https://github.com/areydra/stockroom/blob/main/docs/flow-03-product-edit-to-list.mmd)

### New product flow — list entry, validation, create success, failure, Retry success

![Stockroom new product flow — list entry to wizard validation and Retry success](https://raw.githubusercontent.com/areydra/stockroom/main/docs/assets/flow-04-new-product-validation-to-list.gif)

[Open sequence diagram (.mmd)](https://github.com/areydra/stockroom/blob/main/docs/flow-04-new-product-validation-to-list.mmd)

### Delete flow — success, failure, Retry success

![Stockroom delete flow — delete success, then failure with Retry and success](https://raw.githubusercontent.com/areydra/stockroom/main/docs/assets/flow-05-delete-product.gif)

[Open sequence diagram (.mmd)](https://github.com/areydra/stockroom/blob/main/docs/flow-05-delete-product.mmd)

## Architecture

Stockroom is a client-rendered Next.js App Router application. Server-owned product data and
optimistic cache patches live in RTK Query; URL-addressable query intent, UI chrome, wizard
handoff and preview overlays live in Redux Toolkit slices; active form values and validation live
in React Hook Form. The [Technical Rationale](#technical-rationale--architecture-questions)
section explains the boundaries and failure/race strategies in detail.

### Stack

- Next.js 16 (App Router, `src/proxy.ts`), React 19, strict TypeScript
- Tailwind CSS v4 with `@theme` tokens in `src/app/globals.css`
- Redux Toolkit + RTK Query (`filters`, `ui`, `draft`, `sessionEdits`, `api` slices under
  `src/store/`)
- React Hook Form + Yup (shared create/edit Product Wizard schema)
- localStorage draft (`stockroom.product-draft.v1`) for wizard persistence; session rows and
  edit overlays live in memory
- Vitest + React Testing Library + MSW, Playwright + axe

### Project structure

```text
src/
  app/
    products/
      (directory)/       # /products route group: directory, edit/delete/preview flows
      new/               # /products/new Product Wizard route
  components/
    products/            # ProductWizardReview, ProductWizardForm/Stepper, wizard fields
      ProductWizard/     # Step fields, CategoryField, VariationsField, etc.
    ui/                  # shared primitives: Button, fields, ModalDialog, skeletons, Toast
  constants/             # inventory constants (SKUs, pending-create expiry, debounce)
  hooks/                 # shared hooks: product categories, product wizard form
  lib/                   # schemas, defaults, formatting, SKU/session/draft helpers
  store/                 # Redux store + filters/ui/draft/sessionEdits slices
    api/                 # RTK Query productsApi, cache patches, simulated failure
  testing/               # test render helper, MSW handlers/server, fixtures
  types/                 # Product, API request/response and filter types
e2e/                     # Playwright specs and mock API support
docs/                    # specs, Mermaid flow sources, screenshots and GIF demos
scripts/                 # verify-security.sh
```

### Why ?page=1 is always in the URL

The directory opens on page 1 by default, but the URL intentionally includes `page=1` explicitly
(`/products?page=1`) instead of hiding the default like `/products` does. This keeps the URL and
the visible pagination state aligned: there is no ambiguity between an implicit page 1 and an
explicit page 1.

`page` is always serialized into the query string, so filter changes, pagination resets, shared
links and the `/products?page=1` create handoff all use the same canonical URL shape. Visiting
`/products` directly (or with an invalid `page` value) still works: the page falls back to 1 and
the URL is normalized to `?page=1`.

### Why 12 products per page

`PAGE_SIZE = 12` in `src/constants/inventory.ts` is chosen for the UI layout: the card view uses a
three-column grid on desktop (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`), so 12 cards fill **four
complete rows** with no partial trailing row. The same page size drives the table view, loading
skeletons, pagination and the DummyJSON request `limit`, keeping every view consistent.

## Technical Rationale & Architecture Questions

### Race Condition Handling — rapid search typing with async requests

Implemented in `src/app/products/(directory)/_hooks/use-search-input.ts`,
`use-products-query-params.ts`, and `use-active-products-query.ts`:

- **Typing stays local.** Each keystroke updates a local `draft` state and resets one
  `setTimeout(..., SEARCH_DEBOUNCE_MS)` (300 ms). No Redux dispatch or API request runs while the
  user is still typing.
- **Only the final pause commits.** `onChange` clears the previous timer before scheduling the next
  one; the timer trims the value and compares it with `committedRef.current` before dispatching
  `setSearch`. Equal values are a no-op, so the same search cannot be committed twice.
- **Cleanup prevents zombie timers.** Timers are cleared on unmount and whenever committed Redux
  search changes from URL hydration, Back/Forward or clear. External state cannot be overwritten
  by a stale timer.
- **Hydration gate.** `ProductsDirectory` waits for `ready` from `useProductsQueryParams` before
  mounting list queries, so a default-args request cannot race with initial deep-link URL
  hydration.
- **URL mirror loop guards.** `hydrateFromUrl` only dispatches when parsed filters differ from
  Redux; `hydratingRef`, `replaceNextRef`, `lastWrittenRef` and `areFiltersEqual` prevent external
  URL changes from echoing back as duplicate user navigations or forming a render/navigation loop.
- **Stale responses cannot replace the current view.** RTK Query keys each response by endpoint +
  query args. `useActiveProductsQuery(plan)` reads only the query matching the current Redux query
  plan (`skipToken` prevents inactive endpoints from subscribing/requesting). A response for an
  earlier search string lands in its own cache entry; it cannot overwrite the active result.
- **No AbortController by design.** The debounce prevents a request per keystroke, and cache-key
  isolation plus active-plan selection make stale responses harmless. If a previous request is
  still in flight, it completes into its own cache entry — which is also useful if the user
  returns to that query within `keepUnusedDataFor`.
- **Latest-request-wins elsewhere.** Preview fetches use a request-id guard (`previewRequestRef`)
  so closing the dialog or opening another product ignores late responses.

### State Distribution Boundaries — Redux Toolkit, RTK Query cache, React Hook Form

Each concern has one owner:

| Concern                   | Owner                      | Responsibility and rationale                                                                                                                                                                                                                                       |
| ------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Query intent & navigation | Redux `filters` slice      | `search`, `category`, `sort`, `page`. After initial URL hydration, `filters` is the source of truth and the URL is a bidirectional mirror (C3C contract). RTK Query args derive from it.                                                                           |
| Directory chrome          | Redux `ui` slice           | `viewMode` (`table` / `cards`) only; presentation state stays out of the URL and server cache.                                                                                                                                                                     |
| Draft & session handoff   | Redux `draft` slice        | Saved wizard draft, one-way `pendingCreate` handoff and `sessionLocalCreated`; only the draft is mirrored to `localStorage`.                                                                                                                                       |
| Preview edit overlay      | Redux `sessionEdits` slice | Successful server-origin optimistic edits keyed by product id; preview merges this memory-only overlay over fetched/cached server data.                                                                                                                            |
| Server data & lifecycle   | RTK Query `api` cache      | List/search/category/categories and `getProduct` detail data keyed by args with `keepUnusedDataFor: 86400`, optimistic `updateQueryData` patches, mutation status, cache reads (`select`) and `preferCacheValue`. Lives in the same Redux store under `state.api`. |
| Active wizard values      | React Hook Form            | Field strings, step navigation, dirty state and Yup validation stay local to the wizard; numeric conversion happens in `toProductRequest` at submit.                                                                                                               |
| Ephemeral UI              | Component `useState`/refs  | Dialog targets, combobox query/open state, toast queue, closing animations and text-input draft before debounce.                                                                                                                                                   |

Why this split:

- Putting server data or form field values into `filters`/`ui` would duplicate server truth and turn
  every keystroke into a global Redux update.
- RTK Query owns server lifecycle and optimistic cache mutations, so components never keep
  duplicate product arrays.
- React Hook Form keeps the active form fast and self-contained; validation is scoped to the
  submitted step or whole form rather than global state.
- The search input keeps the _uncommitted_ draft locally and only sends committed values to
  Redux, keeping typing off the global update path.
- Only `draft` has a documented persistence exception (`localStorage`); session products and
  `sessionEdits` reset on reload with the rest of the in-memory store.

### Re-render Optimization — dynamic SKU variations with `useFieldArray`

Implemented in `src/components/products/ProductWizard/VariationsField.tsx` and
`StepPricingStock.tsx`:

- **Uncontrolled inputs via `register`.** Each variation field uses
  ``register(`variations.${index}.${field.key}`)`` through `useFormContext`; there is no `useState`
  or `watch` subscription on the variations array, so typing updates the DOM/RHF store without a
  React state mirror per keystroke.
- **Stable row keys.** Rows key on `field.id` from `useFieldArray` rather than array index, so
  adding or removing one variation does not remount or re-map the remaining inputs.
- **Granular array operations.** `append` adds one row and `remove(index)` removes one row; the
  form does not copy or reassign the whole array on every interaction.
- **Focus without extra state.** `pendingFocusIndexRef` records the newly added row index and an
  effect keyed on `[fields.length, setFocus]` focuses `variations.${index}.color`; no state update
  is needed just to track focus.
- **Static field configuration.** `VARIATION_FIELDS` and wrapper class maps live in
  `src/lib/product-wizard-variations.ts`, outside the component.
- **Deferred validation.** The form uses `mode: "onSubmit"`; RHF validates on Continue/Save via
  `trigger`/Yup instead of revalidating every keystroke. Errors are read only for the affected row
  (`errors.variations?.[index]`).
- **Step-scoped mounting.** `ProductWizardForm` renders `StepPricingStock` only on step 2, so the
  variations subtree is not mounted or subscribed on other steps.
- **Honest scope:** no `React.memo`/`useMemo` wrapper was added inside `VariationsField`, because
  the uncontrolled RHF pattern is sufficient at the expected variation count; it has not been
  profiled under a deliberately large row count. If profiling showed cost, the next step would be
  extracting a memoized `VariationRow` with narrower `useWatch` subscriptions and stable handlers.

Elsewhere, `useMemo` is used where derived work actually benefits (category option lists in
`CategorySelect`, `FilterDrawer`, `CategoryField`, and `useProductCategories`).
`useProductsResultsModel` also guards meta reporting with a serialized report key to avoid
effect-driven render loops.

### Resilience Strategy — optimistic updates and rollback

Implemented in `src/app/products/(directory)/_hooks/use-product-mutations.ts`,
`src/store/api/cache-patch.ts`, `src/lib/optimistic-product.ts` and
`src/store/api/simulated-failure.ts`:

- **Snapshot before mutate.** `buildOptimisticProduct(previous, request)` builds the optimistic
  product. `patchProductUpdate` snapshots affected RTK Query entries via
  `api.util.updateQueryData` — matching cached lists plus an existing `getProduct` detail entry
  (never seeding detail when absent) — and returns an `{ undo }` closure. `patchProductCreate`
  and `patchProductDelete` follow the same snapshot/undo pattern for rows, totals, order and
  category-move rules.
- **Apply before request.** `runUpdateAttempt` applies the patch immediately and marks the product
  pending (`markPending`), which blocks duplicate concurrent attempts and drives the `Saving…`
  badge; Retry is disabled while pending, closing the double-click Retry race.
- **Failure detection before network.** The mutation wrapper draws the simulated failure
  (`Math.random() < 0.2`) before sending a request; HTTP and network errors are normalized into
  `ApiError`. Simulated or real failures roll back with `patch.undo()`, clearing pending state and
  restoring values, order, totals, and existing detail cache. An 8-second error Toast shows
  `Couldn't update product` / `Rolled back to the previous values.` with `Retry`.
- **Retry is deterministic.** Retry rebuilds an optimistic patch from the original product +
  request snapshot, repeats the same PUT payload with a fresh 20% simulated draw, and dismisses
  the retry Toast on success or replaces it on failure.
- **Success keeps optimistic state.** No automatic refetch or invalidation runs. `Saving…`
  resolves from the returned product/stock mapping, a success Toast shows `<title> - <price>`,
  and for server-origin edits `recordSessionEdit(optimistic)` updates the preview overlay only
  after success. Failed/rolled-back edits leave the previous overlay untouched.
- **Create and delete use the same discipline.** Create rollback removes the optimistic row,
  restores total and keeps the saved draft for Retry; delete rollback restores row position/order,
  total and page/clamp behavior. Session-local mutations make zero HTTP calls through
  `simulateSessionMutation` but still roll back cache patches on a simulated failure.
- **Validation evidence.** Covered by `cache-patch.test.ts`, `use-product-mutations.test.tsx`,
  `inventory-edit.test.tsx`, and Playwright edit/delete/session flows including rollback, Retry,
  detail-cache rollback, and edit-without-detail fetch + session overlay.

## Data and API

All data comes from the public DummyJSON API (`https://dummyjson.com`) and images from
`https://cdn.dummyjson.com`. There is no backend, no authentication and no persistence beyond the
wizard draft in localStorage.

### Session data lifecycle

- **Why mutations are local.** DummyJSON's mock write endpoints (`POST /products/add`,
  `PUT /products/{id}`, `DELETE /products/{id}`) return echo responses and do not save any new,
  edited, or deleted product to the server. To keep the UI responsive and optimistic, Stockroom
  applies every create/edit/delete only to browser memory.
- **Create/edit/delete are session-only.** Created rows are added to the in-memory RTK Query list
  cache with a derived `CAT-BRD-TITLE-NNN` SKU; edits patch the cached list rows, existing
  `getProduct` detail cache, and the memory-only `sessionEdits` overlay; deletes remove rows from
  the cached lists. None of these changes survive a reload.
- **Refresh resets to DummyJSON.** Reloading the page clears the in-memory cache/session state and
  fetches the 194 original DummyJSON server products again — every session-created row disappears
  and every edited or deleted server row returns to its original server values.
- **Only exception:** the `/products/new` wizard draft (`stockroom.product-draft.v1`) is saved in
  `localStorage`; it is discarded after a successful save/discard or invalid format.

### Product directory and API contract

- Reads: paginated `GET /products`, `GET /products/search?q=`, `GET /products/categories`,
  `GET /products/category/{slug}`, single-product `GET /products/{id}`, and local full-list
  `limit=0` queries for session overlay search/category/sort.
- Writes: `POST /products/add` for wizard creation, `PUT /products/{id}` for server-origin update,
  and `DELETE /products/{id}` for server-origin delete. All three pass through the simulated 20%
  failure draw before hitting DummyJSON.
- Server responses are transformed by `toProduct`: review arrays and other raw fields not needed by
  the UI are stripped. No response PII reaches Redux or the DOM.

### Product wizard and draft storage

- `/products/new` autosaves `{ schemaVersion: 1, values, currentStep, savedAt }` to localStorage key
  `stockroom.product-draft.v1` (cleared on save success/discard/invalid format) and opens
  `ResumeDraftDialog` on reload.
- Saving the wizard posts once to `POST /products/add` through the simulated-failure mutation
  (20% failure draw) and hands off to `/products?page=1`; the created row is session-local with a
  derived `CAT-BRD-TITLE-NNN` SKU.

### Session-local products

- Session-local create/edit/delete update the RTK Query cache in memory (no POST handoff for edits;
  no PUT or DELETE for session rows) and overlay onto search/category/sort via full-list `limit=0`
  queries. A reload resets session rows and returns the 194 server products.

### Product preview and detail cache

- The eye action opens the read-only Product preview dialog immediately with all create/edit fields
  and no stepper or edit actions.
- A fulfilled `getProduct` detail cache entry shows cached data immediately (no GET, no skeleton);
  a cache miss shows the review-shaped loading skeleton while fetching `GET /products/{id}`.
- Session-local rows render from cache immediately with zero HTTP; closing during load ignores late
  responses; cache-miss failure closes the dialog and uses the error Toast with Retry.
- Edit saves patch an existing detail cache entry optimistically with rollback/Retry but never seed
  an absent entry. Successful server-origin edits also record an in-memory session overlay that
  preview merges over fetched or cached server data, so preview matches the list after edit.
- Preview shares Edit's sheet/dialog enter/exit animation and reduced-motion close behavior.
- Server-origin product edit/delete use the `PUT`/`DELETE` flows with the same simulated failure and
  Retry behavior.

## Testing and quality

- `npm run test` runs the fast, coverage-free unit and integration suite.
- `npm run test:coverage` runs the same suite with the v8 coverage provider, writes `text`,
  `text-summary` and `json-summary` reports to the gitignored `coverage/` directory
  (`coverage/coverage-summary.json` holds the totals), and fails when the scoped aggregate drops
  below 80% for statements, branches, functions or lines. `npm run verify` uses this command as its
  test step.
- Scope: `src/lib/**`, `src/store/**` and `src/app/products/**/_lib/**`, excluding
  `src/lib/fonts.ts` and `**/*.test.{ts,tsx}`. Thresholds apply to the aggregate; there is no
  per-file floor.
- Tests run with Vitest, React Testing Library and the MSW node server in `src/testing/`. MSW
  serves fixtures for every DummyJSON endpoint the app calls (including the `POST /products/add`
  201 echo and `GET /products/{id}` detail response) and starts with
  `onUnhandledFrame: "error"`, so no test reaches the live origin.
  `GET https://dummyjson.com/products/add` is not an endpoint (404 at origin) and is never requested.
- Playwright E2E tests cover browse/accessibility, edit, delete, wizard and session flows; run with
  `npm run test:e2e` (or `npm run test:e2e -- --headed` to watch). The Playwright config builds and
  serves the app on port 3100.

### Coverage report

![Vitest v8 coverage report for Stockroom showing statement, branch, function and line coverage](https://raw.githubusercontent.com/areydra/stockroom/main/docs/assets/stockroom-test-coverage.png)

Screenshot of the real HTML coverage report generated from the latest `npm run test:coverage` run.
To regenerate the HTML view locally, run `npx vitest run --coverage --coverage.reporter=html` and
open `coverage/index.html`.

### Why coverage is not 100%

Coverage is already **96–99%**, and the missing lines are not missing features. Two reasons account
for the gap:

1. **Coverage only measures logic files** — helpers in `src/lib`, Redux/RTK Query code in
   `src/store`, and route `_lib`. Screens, UI components, hooks and Next.js pages are tested by
   component and Playwright tests, but are outside the coverage percentage.
2. **Most uncovered branches are safety fallbacks** — guards for missing cached entries, duplicate
   product IDs, unknown URL sort values, malformed drafts, optional shipping notes and the
   top-level `StoreProvider` wrapper. These states are not reachable through normal typed UI usage,
   so current tests do not trigger them.

| Area                                                     | Why it is not covered                                                         | Where it is tested                                                           |
| -------------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Screens, hooks, Next.js wiring                           | Outside the coverage scope by design                                          | React Testing Library integration tests and Playwright E2E                   |
| Defensive guards in `cache-patch.ts` and `query-plan.ts` | Handle missing/transient cache entries, duplicate IDs and unknown sort values | Reachable paths are covered by cache and directory tests                     |
| Wizard draft/validation fallbacks                        | Defaults for malformed drafts and non-string validation paths                 | Normal validation flows are covered; malformed shapes are not user-reachable |
| `StoreProvider.tsx` app wrapper                          | Mounted by the Next.js app shell rather than imported by unit tests           | App runtime and Playwright E2E                                               |

Adding tests only to force those branches would not make the application safer for real users;
tests stay focused on reachable product flows.

## Scripts

| Script                    | Purpose                                                              |
| ------------------------- | -------------------------------------------------------------------- |
| `npm run dev`             | Next.js development server                                           |
| `npm run build`           | Production build                                                     |
| `npm run start`           | Serve the production build                                           |
| `npm run lint`            | ESLint flat config                                                   |
| `npm run typecheck`       | `tsc --noEmit`                                                       |
| `npm run format:check`    | Prettier check                                                       |
| `npm run test`            | Vitest unit and integration tests (fast, coverage-free)              |
| `npm run test:coverage`   | Vitest with v8 coverage and the 80% scope thresholds                 |
| `npm run test:e2e`        | Playwright end-to-end tests (use `-- --headed` to watch)             |
| `npm run verify:security` | Secret scan, security headers check and npm audit                    |
| `npm run verify`          | lint, typecheck, format:check, test:coverage, build, verify:security |

`verify:security` boots `next start` on a free port when `SECURITY_BASE_URL` is unset and checks
the live CSP, HSTS, `X-Content-Type-Options` and `Referrer-Policy` headers plus inline-script
nonces.

## Security

- `src/proxy.ts` generates a per-request nonce-based Content-Security-Policy and mirrors it on the
  response together with HSTS, `X-Content-Type-Options` and `Referrer-Policy`.
- No secrets or environment variables are required.
- `src/app/layout.tsx` sets `dynamic = "force-dynamic"` so request-time HTML carries the nonce.

## Project docs and contributing

- Phase 1 implementation contract: `docs/specs/01-inventory-directory-and-real-time-sync.md`,
  including the preview, edit-cache and session-overlay sequence diagrams.
- Phase 2 implementation contract: `docs/specs/02-multi-step-product-wizard.md`.
- Phase 3 implementation contract: `docs/specs/03-automated-unit-integration-testing.md`.

AI or human contributors should read `AGENTS.md` first. Before opening a PR, run the checks in
[Quick start → Verify everything](#verify-everything) or the full `npm run verify` gate.
