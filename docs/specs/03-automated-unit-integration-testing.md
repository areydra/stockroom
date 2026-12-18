---
title: Automated unit and integration testing for schemas, Redux slices and the wizard submission flow
project: stockroom
phase: 3 of 3
target: frontend
status: approved
spec_version: 1
owner: areydra
reviewed_by: [frontend-senior]
date: 2026-12-18
repo: /Users/areydra/Projects/Stockroom/Stockroom
---

# Automated unit and integration testing for schemas, Redux slices and the wizard submission flow

## 1. Context and goal

Phase 1 ships the `/products` directory with URL/Redux/API-cache synchronized browsing, editing and
deleting. Phase 2 ships the `/products/new` four-step Product Wizard with draft persistence, the
shared create/edit Yup schema, session-local create/edit/delete and the session overlay. Both phases
were delivered test-first and carry a large Vitest suite: at the time of this spec the repository has
81 passing test files and 448 passing tests, a real MSW node server wired into `src/testing/setup.ts`
with DummyJSON contract handlers (`POST /products/add` returns 201 with the partial echo), and
integration suites for the wizard and the directory handoff.

What is still missing for Feature 3 is systematic, measured test coverage of the logic layer:

- `vitest.config.ts` has no coverage configuration and `@vitest/coverage-v8` is not installed, so
  there is no coverage number and no gate for the "> 80% coverage on validation schemas, helper
  functions, and Redux slices" target.
- The Phase 2 schema suite covers the Feature 2 rules, but the Feature 3 matrix (SKU format, price
  and quantity bounds, fragile-handling conditionals, and the validation helper that turns Yup errors
  into step paths) is not enumerated case-by-case, and `src/lib/product-wizard-validation.ts` has no
  direct unit test.
- The Redux slice suites cover the basic reducers, but the optimistic rollback states (cache-patch
  undo snapshots, the `pendingCreate` queue/clear handoff, simulated failure boundaries) need an
  explicit, named matrix.
- The multi-step wizard submission integration flow with MSW intercepting
  `POST https://dummyjson.com/products/add` exists only in pieces: `inventory-wizard.test.tsx`
  explicitly asserts that no POST runs, and `inventory-create.test.tsx` exercises the create handoff
  from a pre-seeded queue. No single suite drives a blank Step 1 wizard through Step 4 Save while
  MSW intercepts the POST.

Phase 3 adds the coverage tooling, completes the Yup schema, Redux slice/rollback and helper test
matrices, adds the end-to-end-in-Vitest wizard submission suite backed by MSW, and wires the 80%
thresholds into the verification gate. It changes no application behavior, route, component or
runtime dependency; the deliverable is test code, test configuration and documentation.

## 2. Scope

### In scope

- Coverage tooling per owner decision **1A**: add the exact-pinned devDependency
  `@vitest/coverage-v8@5.1.2` (peer of the installed `vitest@5.1.2`), configure coverage in
  `vitest.config.ts` (provider `v8`, `text`, `text-summary` and `json-summary` reporters, scoped
  `include`, explicit `exclude`, and thresholds), and add the `test:coverage` script
  (`vitest run --coverage`).
- Coverage scope per owner decision **3A**: `src/lib/**`, `src/store/**` and
  `src/app/products/**/_lib/**`, excluding `src/lib/fonts.ts` (Next font loader, no testable logic),
  all test files (`**/*.test.{ts,tsx}`), and all files outside those globs. `src/testing/**` is
  test infrastructure, not product logic, and is not counted.
- Thresholds per owner decision **4A**: at least 80% for statements, branches, functions and lines,
  computed over the scoped aggregate. No per-file floor is required by Feature 3; a single file
  below 80% is acceptable only when the scoped aggregate clears all four thresholds.
- Yup schema tests per the Feature 3 bullet:
  - SKU format: `SKU_PATTERN` / `^SKU-[A-Z]{3}-[0-9]{4}$` valid and invalid forms, empty SKU, and
    case-insensitive duplicate rejection on the later variation row.
  - Price and numeric bounds: price greater than 0 (0, negative, non-numeric, whitespace, empty),
    stock whole number 0 or more (0, negative, fraction, non-numeric), discount 0–99 inclusive
    (0, 99, 100, negative, non-numeric, empty), shipping dimensions/weight greater than 0.
  - Fragile-handling conditional logic: `requiresSpecialHandling: false` requires neither
    disclaimer nor notes; `true` requires the hazardous disclaimer checked and notes of at least 10
    trimmed characters; boundary lengths (9 vs 10), the exact error paths and messages, and the
    `otherwise` branch.
  - Full wizard schema composition and the per-step schemas (`basicInfoSchema`,
    `pricingStockSchema`, `shippingSchema`) and direct tests of
    `src/lib/product-wizard-validation.ts` (`collectStepValidationIssues`,
    `collectWizardValidationIssues`, `firstInvalidPath`).
- Redux slice tests per the Feature 3 bullet:
  - `product-draft-slice.ts`: draft save/hydrate/discard transitions, first-write-wins create queue,
    `clearPendingCreate`, `completeCreate` clearing the draft and setting `sessionLocalCreated`,
    selector fallbacks and the optimistic rollback handoff states.
  - `filters-slice.ts` and `ui-slice.ts`: every reducer branch, no-op identity branches, page reset
    rules, invalid page inputs and clear-filters reset.
  - Store wiring in `src/store/index.ts` and `src/store/store.test.ts`.
  - Optimistic rollback states: `patchProductUpdate`, `patchProductDelete` and `patchProductCreate`
    apply → undo round trips (including negative session ids, category-move removal, retained rows
    and no-op patches), `drawMutationFailure` / `simulateSessionMutation` / `normalizeApiError`
    branches, and the mutation hook rollback/retry assertions in
    `use-product-mutations.test.tsx` where a branch is not yet asserted.
- Integration test per the Feature 3 bullet: a new suite
  `src/app/products/new/inventory-wizard-submit.test.tsx` using React Testing Library, the store
  harness and the MSW node server to drive a blank `/products/new` wizard through Steps 1–4, click
  `Save product`, navigate to `/products?page=1`, and intercept `POST https://dummyjson.com/products/add`
  with the existing MSW handler, asserting the exact request body, the 201 partial echo handling,
  the optimistic session row, the draft clear and the zero-extra-request rule. Failure branches use
  per-test MSW overrides (HTTP 500, network error) and a stubbed random draw for the 20% simulated
  failure, asserting rollback, retained draft, error toast and single-POST Retry.
- MSW handler contract tests in `src/testing/msw/handlers.test.ts` for the `POST /products/add`
  handler (201 echo fields, recorded body, no GET handler on that path) and the unhandled-frame
  error mode in `src/testing/setup.ts`.
- Helper-function tests for uncovered branches reported by the coverage baseline, with direct suites
  for `src/lib/product-wizard-steps.ts`, `src/lib/product-wizard-validation.ts` and the directory
  helpers `src/app/products/(directory)/_lib/product-thumb.ts` and `sort-label.ts`; existing helper
  suites are extended only where the coverage report shows an uncovered branch.
- Gate wiring per owner decision **2A**: `npm run verify` replaces its `npm run test` step with
  `npm run test:coverage` so the thresholds are enforced by the six-command gate; `npm run test`
  remains available for fast local iteration without coverage. `AGENTS.md`, `README.md` and
  `src/testing/tooling.test.ts` are updated to match.

### Out of scope

- Any application behavior, route, component, style or copy change. Phase 1/2 behavior and every
  accepted Phase 1/2 owner decision remain canonical.
- Any new runtime dependency, bundle change, CSP/header change or new environment variable.
- CI configuration. The repository has no CI workflow; the gate is the local `npm run verify` chain
  recorded in `AGENTS.md`.
- Playwright end-to-end suites (`e2e/**`) and accessibility axe runs. Phase 2 already covers them;
  Phase 3 changes no UI, so no E2E suite is added or modified.
- Mutation testing, property-based testing, snapshot testing, visual regression, coverage badges or
  uploading coverage to a service, per-file coverage thresholds, and browser-mode MSW workers.
- Changing the existing `inventory-create.test.tsx`, `inventory-wizard.test.tsx` or
  `use-product-mutations.test.tsx` expectations except to add an assertion for a genuine uncovered
  branch identified by the coverage report. No existing assertion is deleted or loosened.
- Fixing a product defect if a new Phase 3 test exposes one. Such a finding is recorded as a
  blocking row in §13 and raised as a spec amendment instead of silently changing app code.

### Feature 3 requirement coverage

| Requirement bullet | Where satisfied |
|---|---|
| Yup Schema Tests: SKU format, price bounds, fragile handling conditional logic | §4.2, §6.3, §8.3, §10 AC4 |
| Redux Slice Tests: draft saving, filter updates, optimistic rollback states | §4.3, §6.3, §8.4, §10 AC5 |
| Integration Test with MSW: multi-step wizard submission with RTL + MSW intercepting `POST https://dummyjson.com/products/add` | §4.4, §5, §8.5, §10 AC6–AC8 |
| Target Coverage: > 80% on validation schemas, helper functions and Redux slices | §4.1, §6.1–§6.2, §8.1, §10 AC1–AC3, AC10, AC14 |

### Amendments to the approved Phase 1 and Phase 2 specs

These Phase 3 decisions supersede the named statements; every other Phase 1/2 decision remains
canonical:

| Prior statement superseded | Phase 3 rule |
|---|---|
| Phase 1 §11 and Phase 2 §11 test plans describe unit, integration and e2e suites without a coverage target or coverage tooling | Phase 3 adds the scoped 80% coverage thresholds, the coverage provider and `npm run test:coverage`; the Phase 1/2 test plans remain the baseline suite and Phase 3 extends them |
| `AGENTS.md` gate: `lint && typecheck && format:check && test && build && verify:security` | `verify` runs `lint && typecheck && format:check && test:coverage && build && verify:security` per owner decision 2A; `npm run test` keeps its coverage-free meaning |
| Phase 2 §11 test plan: wizard submission integration coverage is split between `inventory-wizard.test.tsx` (no POST) and `inventory-create.test.tsx` (pre-seeded handoff) | Adds `src/app/products/new/inventory-wizard-submit.test.tsx` driving the blank wizard through Step 4 Save with MSW intercepting `POST /products/add`; existing suites remain unchanged |
| Phase 1/2 dependency lists: no coverage package | Adds the devDependency `@vitest/coverage-v8@5.1.2` exact pin, matching `vitest@5.1.2` (§9.1); no runtime dependency changes |
| Phase 3 §2 out-of-scope and T6: "no application behavior/source changes in Phase 3" | Owner-approved T6a exception (2026-12-18, decision 7A): the rapid double-click Save defect exposed by T6 is fixed in `src/app/products/new/_hooks/use-new-product-submit.ts` with a synchronous `submittingRef` guard plus a unit test; recorded in §12 row 6a and §13 |

## 3. Actors, roles and environments

Phase 3 has two human actors and no authentication, accounts, roles or tenant boundary (Phase 1 §3
unchanged):

- **Developer** — the same operator role from Phases 1–2, working locally. Runs `npm run test` for
  fast feedback, `npm run test:coverage` for the coverage report, and `npm run verify` before
  reporting a task done. Writes and updates the test suites and test tooling.
- **Owner / reviewer** — approves the spec, approves each Phase 3 task before it starts, reviews the
  task diff and verification output, and approves each task's commit. The task-gated delivery rules
  apply unchanged: no task starts without its own approval, and a commit approval is not permission
  to start the next task.

Environments:

| Environment | Used by | Behavior |
|---|---|---|
| Vitest `jsdom` | All `.test.ts(x)` suites under the default config | React Testing Library renders components; MSW node server intercepts every `https://dummyjson.com` request; `src/testing/setup.ts` cleans up after each test |
| Vitest `node` | `src/testing/tooling.test.ts` (already declares `// @vitest-environment node`) | Reads repo config files (`package.json`, `vitest.config.ts`, `.prettierrc`, `tsconfig.json`) to assert the tooling contract |
| Coverage (Vitest v8 provider) | `npm run test:coverage` only | Instruments the scoped source globs while the full Vitest suite runs; writes `text`, `text-summary` and `json-summary` reports to `coverage/` (already in `.gitignore`) and exits non-zero when a threshold fails |
| Playwright | Untouched | Not run for Phase 3 tasks; no UI change |

Denied / absent:

- Tests must never reach the real DummyJSON origin. `src/testing/setup.ts` runs
  `server.listen({ onUnhandledFrame: "error" })`; any unhandled DummyJSON request fails the test.
  (`GET https://dummyjson.com/products/add` returns 404 at the origin — DummyJSON exposes only
  `POST /products/add` — so a naive GET or a test that bypasses MSW fails by design instead of
  silently passing.)
- No test may commit a secret, use `NEXT_PUBLIC_*` configuration or write outside `localStorage` key
  `stockroom.product-draft.v1` (the existing tests already manage that key and clear it).
- Coverage output, reports and snapshots are not committed; `coverage/` is already ignored by git
  and ESLint.
- Hidden coverage suppression (`/* v8 ignore */`, `istanbul ignore`, excluding files from coverage
  to make thresholds pass) is not allowed. A scope or exclusion change requires a spec amendment.

## 4. Flows

Each flow is written as numbered steps with its failure branch and a sequence diagram. Participants:
Developer, Vitest, Coverage provider (v8), Redux store, MSW node server, React Testing Library,
DummyJSON origin (never contacted in tests).

### 4.1 Coverage measurement and threshold gate

1. The developer runs `npm run test:coverage`, which executes `vitest run --coverage`.
2. Vitest loads `vitest.config.ts`: provider `v8`, reports directory `coverage/`, reporters
   `["text", "text-summary", "json-summary"]`, `include` equal to owner scope
   `src/lib/**`, `src/store/**`, `src/app/products/**/_lib/**`, and `exclude` equal to
   `src/lib/fonts.ts`, `**/*.test.{ts,tsx}`, `src/testing/**`, and Vitest defaults for
   `node_modules`/type declarations.
3. Vitest runs the full unit and integration suite under the existing `jsdom` environment and
   `src/testing/setup.ts` (MSW server `onUnhandledFrame: "error"`, RTL cleanup, timer reset, request
   log reset).
4. The v8 provider records statement, branch, function and line coverage for scoped files only and
   computes the four scoped aggregate percentages.
5. **Positive branch.** All four aggregates are ≥ 80%. Vitest prints the text reporter tables and
   the summary, writes `coverage/coverage-summary.json`, and exits 0.
6. **Negative branch.** Any aggregate is below 80%. Vitest prints the reporter tables, marks the
   failing metric, writes the summary, and exits non-zero with the threshold error. The task is not
   done; the developer adds the missing assertions (or corrects an over-broad exclusion with an
   approved amendment) and re-runs.
7. `npm run verify` uses `npm run test:coverage` as its test step, so the same thresholds gate every
   task commit. A task that leaves an aggregate at ≥ 80% but below the previous run's number must
   explain the movement in the task report; no threshold is lowered to accommodate a regression.

```mermaid
sequenceDiagram
  autonumber
  participant Dev as Developer
  participant V as Vitest runner
  participant Cov as V8 coverage provider
  participant Rep as coverage/coverage-summary.json
  Dev->>V: npm run test:coverage (vitest run --coverage)
  V->>V: Load vitest.config.ts coverage scope and thresholds (80 each)
  V->>V: Run all *.test.ts(x) suites with MSW setup
  V->>Cov: Instrument scoped files while tests execute
  Cov->>Rep: Write text, text-summary and json-summary reports
  alt All four aggregates >= 80%
    Rep-->>Dev: Exit 0 and summary table
  else Any aggregate below threshold
    Rep-->>Dev: Exit non-zero with threshold error
    Dev->>V: Add missing cases or fix gaps, then re-run
  end
```

### 4.2 Yup schema validation test flow

1. Each schema suite builds a known-valid `ProductWizardFormValues` fixture (`VALID` in
   `product-wizard-schema.test.ts`), then overrides only the fields under test and calls
   `schema.validate(values, { abortEarly: false })` (or `isValidSync` for the synchronous helper
   path).
2. The suite asserts either a resolved value or, on rejection, collects `ValidationError.inner`
   entries into a path → first-message map and asserts the exact path and message from
   `product-wizard-schema.ts` (for example `variations[0].sku` → `Use SKU-XXX-0000`,
   `price` → `Price must be greater than 0`, `specialShippingNotes` → `Shipping notes must be at
   least 10 characters`).
3. For the validation helper `src/lib/product-wizard-validation.ts`:
   `collectStepValidationIssues(step, values)` / `collectWizardValidationIssues(values)` run the
   schema synchronously with `abortEarly: false`, normalize Yup paths (`variations[0].sku` →
   `variations.0.sku`), dedupe by path, and return `{ path, message }[]`.
   `firstInvalidPath(step, issues, rows)` walks the step field order and the variation rows and
   returns the first invalid `Path<ProductWizardFormValues>` or `null`.
4. The helper suite asserts: empty issues for valid values; one issue per invalid field; array-path
   normalization; duplicate-path dedupe keeping the first message; a thrown non-`ValidationError`
   propagates; an issue without a usable path is skipped; `firstInvalidPath` returns fields in
   `PRODUCT_WIZARD_STEP_FIELDS` order, variation rows in row/key order, `variations` itself when the
   array-level `unique-sku` test fails without a child path, and `null` for step 4 or an empty issue
   list.
5. **Failure branch.** If a new case fails unexpectedly, the suite must not weaken the assertion; the
   mismatch is reported as a blocking finding in §13 and the spec is amended if the schema message
   or rule itself is wrong.

```mermaid
sequenceDiagram
  autonumber
  participant T as Schema spec
  participant Y as Yup schema
  participant H as product-wizard-validation
  T->>T: Start from VALID values and override target fields
  T->>Y: validate(values, { abortEarly: false })
  alt Valid values
    Y-->>T: Resolved object
    T->>T: Assert value preserved
  else Invalid values
    Y-->>T: ValidationError with inner entries
    T->>T: Map path -> message and assert exact message
  end
  T->>H: collectStepValidationIssues(step, values)
  H->>Y: validateSync(values, { abortEarly: false })
  H->>H: Normalize array paths, dedupe, order by step fields
  H-->>T: ValidationIssue[]
  T->>H: firstInvalidPath(step, issues, rows)
  H-->>T: First invalid path or null
```

### 4.3 Redux slice and optimistic rollback test flow

1. **Slice reducers.** Each suite constructs an explicit state, dispatches an action creator from the
   slice, and asserts the resulting state and unchanged fields. No-op reducers assert identity
   (`toBe`) or deep equality per the existing suite style. `initialState` is asserted from
   `reducer(undefined, { type: "init" })`.
2. **Draft slice.** Cases: `hydrateDraft(draft | null)`, `saveDraft` replacement, `discardDraft`
   clearing only `savedDraft`, `queueCreate` accepting only the first payload while a pending create
   exists, `clearPendingCreate` clearing only the handoff, `completeCreate` clearing draft and
   handoff and setting `sessionLocalCreated: true`, `sessionLocalCreated` surviving every later
   action, selectors `selectSavedDraft`, `selectPendingCreate`, `selectSessionLocalCreated` and
   `selectDraftTitle` (trimmed title, blank fallback `Untitled product`, null draft fallback).
3. **Filters and UI slices.** Cases: `hydrateFromUrl` applies differing values and no-ops on equal
   values; `setSearch` trims and resets page; `setCategory` resets page only on change and accepts
   `null`; `setSort` never touches page and ignores equal values; `setPage` accepts positive integers
   only; `clampPage` reduces when above the maximum and floors/ignores below 1; `clearFilters`
   returns a fresh initial state; `setViewMode` changes and no-ops on the same mode; selectors return
   the slice and page.
4. **Store wiring.** `makeStore` exposes exactly `filters`, `ui`, `draft`, `sessionEdits`, `api`, and a
   dispatched filter action changes no other slice (existing `store.test.ts` extended only if a gap exists).
5. **Optimistic cache patch rollback.** For each of `patchProductUpdate`, `patchProductDelete`,
   `patchProductCreate`: seed the store's RTK Query `api.queries` entries directly or through the
   existing helper, call the patch, assert the mutated cache (rows, order, totals, category-move
   removal), call `patch.undo()`, and assert the exact prior cache (rows, order, totals). Include
   negative session ids, the no-op patch when the row or default page is absent, existing-id
   create no-op, and the category-slug mismatch removal branch.
6. **Failure simulation.** `drawMutationFailure` rejects only below `0.2` (boundary 0.2 returns
   false; 0.199 returns true); `simulateSessionMutation` draws once, rejects with
   `{ kind: "simulated" }` below the threshold and resolves the value on a microtask otherwise;
   `normalizeApiError` handles `ApiError` pass-through, HTTP status/data message lifting, the
   `FETCH_ERROR` / `TIMEOUT` / `PARSING_ERROR` network branches, unknown errors and the fallback.
7. **Rollback in the mutation hook.** Where a branch in `use-product-mutations.ts` is not yet
   asserted by `use-product-mutations.test.tsx`, add a case: optimistic patch applied on start, on
   simulated or HTTP failure the patch is undone, pending state cleared, draft retained for create,
   toast with `Retry`, and Retry reuses the same payload and runs one request (or zero requests for
   session-local mutations, which stay cache-only).
8. **Failure branch.** A rollback case that leaves a stale optimistic row or does not restore the
   prior total means either the test seeding is wrong or the product behavior is wrong; stop, report,
   and amend the spec rather than patching app code inside Phase 3.

```mermaid
sequenceDiagram
  autonumber
  participant T as Slice or hook spec
  participant S as Redux store (filters, ui, draft, sessionEdits, api)
  participant P as Cache patch helper
  participant M as Simulated failure helper
  T->>S: dispatch(slice action) via reducer / store
  S-->>T: Assert next state, selectors and untouched slices
  T->>S: Seed cached RTK Query list entries
  T->>P: patchProductUpdate / patchProductDelete / patchProductCreate
  P->>S: updateQueryData drafts and returns undo snapshots
  T->>T: Assert optimistic row, order and total
  T->>M: drawMutationFailure(random) / simulateSessionMutation(value, random)
  alt Draw fails (< 0.2) or HTTP error
    M-->>T: { kind: "simulated" } / rejected ApiError
    T->>P: patch.undo()
    P->>S: Restore previous rows, order and total
    T->>T: Assert rollback, retained draft and Retry toast
  else Draw passes
    M-->>T: Resolved value
    T->>T: Assert committed row and cleared pending state
  end
```

### 4.4 MSW wizard submission integration flow

1. `inventory-wizard-submit.test.tsx` renders the real `/products/new` page module
   (`src/app/products/new/page.tsx` / `NewProductPage`) with the store harness
   (`renderWithStore` from `src/testing/render.tsx`), a fresh `makeStore()`, mocked
   `next/navigation` (`useRouter().push` spy, `useSearchParams`), and the MSW node server already
   active from `src/testing/setup.ts`. The existing `getCategories` and priming
   `getProducts({ limit: 12, skip: 0 })` GETs are served by the existing MSW handlers.
2. The developer fills Step 1 (title, brand, category via the `product-wizard-category` listbox,
   description ≥ 20 characters), clicks `Continue`, fills Step 2 (price, stock, discount, and a
   variation row with a valid `SKU-XXX-0000` code), clicks `Continue`, fills Step 3 (weight, width,
   height, depth and the fragile conditional pair when `requiresSpecialHandling` is on), clicks
   `Review`, and lands on Step 4 with the three review cards.
3. The developer clicks `Save product`. `useNewProductSubmit` validates with
   `productWizardSchema`, saves the Step 4 draft to Redux and `localStorage`, queues
   `PendingCreate` with the synthesized session product and `toProductRequest(values)` payload, and
   pushes `/products?page=1`.
4. The test renders the directory route after navigation with the same store (the pattern used by
   `inventory-create.test.tsx`), which consumes the queued handoff: the optimistic session row is
   inserted into the cached default page, then `createProduct` runs the 20% draw and calls
   `POST https://dummyjson.com/products/add` with the JSON body returned by `toProductRequest`.
5. **Positive branch.** With the random draw stubbed to pass (`vi.spyOn(Math, "random")` returning
   ≥ 0.2) and the default MSW handler, the handler records the request and returns 201 with the
   partial echo `{ id: 195, title, price, stock, description, brand, category, discountPercentage }`.
   The app ignores that echo (`responseHandler` reads text, `CreateProductResponse = { ok: true }`).
   Assertions: exactly one recorded POST to `/products/add` with the exact mapped body (title,
   brand, category, description, price, stock, discountPercentage, variations, weight, dimensions,
   requiresSpecialHandling and, when fragile is on, hazardousMaterialDisclaimer + trimmed
   specialShippingNotes); the session row appears with `Saving…` then its real controls enabled; the
   draft is cleared from Redux and `localStorage`; `router.push` was called once with
   `/products?page=1`; no extra list GET was issued beyond the priming and categories reads; the
   success toast copy is rendered.
6. **Failure branch — simulated 0.2 draw.** Stub `Math.random` below 0.2: zero POST requests are
   recorded; the optimistic row is removed, the total reverts to 194; the draft remains in Redux and
   `localStorage`; the error toast `Couldn't create product` / `Your draft is still saved in this
   tab. Try again.` with `Retry` shows; clicking `Retry` with the draw passing performs exactly one
   POST with the same body and commits the row.
7. **Failure branch — HTTP 500.** Override the handler with
   `server.use(http.post(`${API_ORIGIN}/products/add`, () => new HttpResponse(null, { status: 500 })))`:
   one POST is recorded, the row rolls back, the total reverts, the draft is retained, the error
   toast with `Retry` appears, and no second POST occurs without a Retry click.
8. **Failure branch — network error.** Override with
   `() => HttpResponse.error()`: same rollback/draft/toast assertions after one recorded attempt;
   `normalizeApiError` yields the network error.
9. **Priming branch.** An override that fails the priming GET `GET /products?limit=12&skip=0` before
   Save shows the Step 4 inline priming error with `Retry`, keeps Save disabled and records zero
   POSTs; clicking `Retry` with the default handler restores priming and lets Save proceed.
10. **Cleanup.** `src/testing/setup.ts` resets MSW handlers and the request log after every test;
    the new suite restores `Math.random` spies and resets `resetSessionProductSequenceForTests()`
    in `beforeEach`/`afterEach` so tests are order-independent. The browser is never pointed at the
    live DummyJSON origin.

```mermaid
sequenceDiagram
  autonumber
  actor Dev as Developer test
  participant UI as NewProductPage / ProductsPage (RTL)
  participant Store as Redux store (draft + RTK Query cache)
  participant LS as localStorage draft key
  participant MSW as MSW node server
  participant Origin as dummyjson.com (not contacted)

  Dev->>UI: Render /products/new with store, mock router, MSW active
  UI->>MSW: GET /products/categories + GET /products?limit=12&skip=0 (priming)
  MSW-->>UI: Category fixtures + first product page
  Dev->>UI: Fill Steps 1-4, choose category, add variation, click Review
  UI-->>Dev: Review cards and enabled Save product
  Dev->>UI: Click Save product
  UI->>Store: Validate, saveDraft, queueCreate, push('/products?page=1')
  UI->>LS: Write stockroom.product-draft.v1 (Step 4)
  Dev->>UI: Render ProductsPage with the same store
  UI->>Store: Consume PendingCreate; optimistic session row inserted
  UI->>MSW: POST https://dummyjson.com/products/add with mapped body
  alt Default handler (201 partial echo, random draw passes)
    MSW-->>UI: 201 { id: 195, partial fields } (echo ignored)
    UI->>Store: completeCreate clears draft, sessionLocalCreated = true
    UI->>LS: Remove stockroom.product-draft.v1
    Dev->>Dev: Assert one POST body, session row, toast, no extra GET
  else Simulated draw or HTTP 500 or network error
    MSW-->>UI: 500 / network error (or no POST for simulated draw)
    UI->>Store: Undo patchProductCreate, keep savedDraft
    Dev->>Dev: Assert rollback, total 194, draft retained, Retry toast
    Dev->>UI: Click Retry with a passing handler
    UI->>MSW: Exactly one retry POST with the same payload
  end
  Note over MSW,Origin: Unhandled frames error via server.listen({ onUnhandledFrame: "error" }); the live origin is never called
```

## 5. External API and test-double contract

### 5.1 Unchanged DummyJSON endpoints

The Phase 1 and Phase 2 API contract is unchanged, with the owner 20A single-product read added for
the Product preview dialog. The MSW handlers in
`src/testing/msw/handlers.ts` already serve every endpoint the app calls:

| Endpoint | Handler behavior | Tests relying on it |
|---|---|---|
| `GET https://dummyjson.com/products/categories` | 200 with 24 synthetic category fixtures | Directory, wizard category list |
| `GET https://dummyjson.com/products/search` | Title substring match, pagination, no sort params | Search integration suites |
| `GET https://dummyjson.com/products/category/:slug` | Category match, pagination, unknown slug → 200 empty | Category integration suites |
| `GET https://dummyjson.com/products` | Sorted/paginated 194 fixtures (`limit` 12 or 0) | Directory pages, priming |
| `GET https://dummyjson.com/products/:id` (numeric regex) | Single fixture by id, raw product shape, 404 for unknown id | Preview dialog cache-miss loading skeleton/delayed swap, cache-hit zero GET, edit detail patch/rollback/Retry, edit-without-cache fetch + session overlay merge (preview matches list and remains merged on cache hit), close-during-load and error/Retry tests (server-origin cache miss fetch, session-local not called) |
| `PUT https://dummyjson.com/products/:id` | Echoes merged body, 404 for unknown id | Edit mutation tests |
| `DELETE https://dummyjson.com/products/:id` | Echoes product, 404 for unknown id | Delete mutation tests |
| `POST https://dummyjson.com/products/add` | Records body, returns 201 partial echo | Create handoff, Phase 3 wizard submission |

### 5.2 `POST https://dummyjson.com/products/add` — create product contract

- Request: JSON body equal to the `CreateProductRequest` produced by `toProductRequest(values)`:
  `title`, `brand`, `category`, `description`, `price`, `stock`, `discountPercentage`,
  `variations` (array of `{ color, size, sku, extraPrice }`), `weight`,
  `dimensions` (`{ width, height, depth }`), `requiresSpecialHandling`, and only when
  `requiresSpecialHandling` is true, `hazardousMaterialDisclaimer: true` and
  `specialShippingNotes`.
- Response at the real origin: 201 with an echo of only eight fields and a fixed `id: 195`
  (`title`, `price`, `stock`, `description`, `brand`, `category`, `discountPercentage`).
- App handling: `createProduct` sets `responseHandler: (response) => response.text()` and maps any
  non-2xx result through `normalizeApiError`; any 2xx text body (including the partial echo) is
  ignored and resolves `{ ok: true }`. Identity, SKU and session row come from `allocateSessionIdentity`
  / `buildCreatedProduct`, not from the response.
- `GET https://dummyjson.com/products/add` is not a DummyJSON endpoint and returns 404 at the origin.
  The MSW handler table intentionally has no GET handler for that path; tests must never rely on a
  GET there or let an unhandled frame pass. (This matches the runtime context warning for the
  origin URL: the URL is valid only for POST.)

```ts
// The existing MSW handler this spec relies on (src/testing/msw/handlers.ts)
http.post(`${API_ORIGIN}/products/add`, async ({ request }) => {
  const body = (await request.json()) as Record<string, unknown>;
  recordRequest(request, body);
  return HttpResponse.json(
    {
      id: 195,
      title: body.title,
      price: body.price,
      stock: body.stock,
      description: body.description,
      brand: body.brand,
      category: body.category,
      discountPercentage: body.discountPercentage,
    },
    { status: 201 },
  );
}),
```

### 5.3 Failure overrides for the wizard submission suite

- HTTP 500: `server.use(http.post(`${API_ORIGIN}/products/add`, () => new HttpResponse(null, { status: 500 })))`.
- Network failure: `server.use(http.post(`${API_ORIGIN}/products/add`, () => HttpResponse.error()))`.
- Priming failure: `server.use(http.get(`${API_ORIGIN}/products`, () => new HttpResponse(null, { status: 500 })))`
  only for a test that does not need the priming read; otherwise use a one-time override
  (`{ once: true }`) and restore the default handler for Retry.
- Simulated 20% draw: `vi.spyOn(Math, "random").mockReturnValue(0.1)` (failure) or `0.2` / `0.5`
  (pass, boundary at `0.2` passes); restore in `afterEach` with `vi.restoreAllMocks()`.
- Request assertions use `getRequestLog()` and `getRequestRecords()` from
  `src/testing/msw/handlers.ts`; the shared `setup.ts` resets both after each test.
- `server.listen({ onUnhandledFrame: "error" })` stays in `src/testing/setup.ts`; a new tooling test
  asserts that option is present so no future edit can silently disable the network guard.
- No test adds a `delay()` longer than 50 ms; the suite must stay fast and deterministic.

### 5.4 No live network invariant

No unit or integration test may call the real DummyJSON origin. The MSW server is started in
`beforeAll` and reset after each test; all API interactions are handled by `src/testing/msw/handlers.ts`
or per-test `server.use` overrides. Playwright suites continue to intercept DummyJSON with fixtures
as documented in Phase 1/2 and are not touched by Phase 3.

## 6. Data model and coverage contract

### 6.1 Coverage scope and exclusions

Owner decision **3A**. The `coverage.include` array in `vitest.config.ts` is exactly:

```ts
include: ["src/lib/**", "src/store/**", "src/app/products/**/_lib/**"],
exclude: ["src/lib/fonts.ts", "**/*.test.{ts,tsx}"],
```

`src/testing/**` and all route components/hooks outside `_lib` are not matched by the include
globs. The rationale: these three globs are the Feature 3 target categories — validation schemas
and helpers (`src/lib`), Redux slices and API/cache helpers (`src/store`), and directory helper
functions (`src/app/products/**/_lib`). `src/lib/fonts.ts` only wires `next/font` and has no
testable logic; excluding it is recorded as owner decision 3A and must not be widened without an
amendment.

### 6.2 Thresholds

Owner decision **4A**. `coverage.thresholds` in `vitest.config.ts`:

| Metric | Threshold | Applies to |
|---|---|---|
| `statements` | 80 | Scoped aggregate |
| `branches` | 80 | Scoped aggregate |
| `functions` | 80 | Scoped aggregate |
| `lines` | 80 | Scoped aggregate |

The thresholds are checked by Vitest after the full suite finishes; a failed threshold exits
non-zero and fails `npm run test:coverage` and therefore `npm run verify`.

### 6.3 Coverage scope inventory

Every scoped file, its role, its current suite and the Phase 3 gap to close. "Extend" means add
cases only where the coverage baseline shows an uncovered branch; "new" means a new test file is
required by this spec.

| File | Category | Current suite | Phase 3 gap |
|---|---|---|---|
| `src/lib/product-wizard-schema.ts` | Validation schema | `product-wizard-schema.test.ts` | Extend the SKU/price/stock/discount/fragile matrix (§8.3) |
| `src/lib/product-wizard-validation.ts` | Validation helper | none (exercised indirectly only) | New `product-wizard-validation.test.ts` |
| `src/lib/product-draft-storage.ts` | Validation schema + helper | `product-draft-storage.test.ts` | Extend structural-schema rejections if the baseline shows uncovered branches |
| `src/lib/product-wizard-defaults.ts` | Helper | `product-wizard-defaults.test.ts` | Extend only for uncovered branches |
| `src/lib/product-wizard-steps.ts` | Helper | none | New `product-wizard-steps.test.ts` (`stepState` branches) |
| `src/lib/product-wizard-variations.ts` | Constants | exercised by step field tests | No direct test needed (no branches) |
| `src/lib/product-sku.ts` | Helper | `product-sku.test.ts` | No gap expected; verify baseline |
| `src/lib/session-product.ts` | Helper | `session-product.test.ts` | No gap expected; verify baseline |
| `src/lib/optimistic-product.ts` | Helper | `optimistic-product.test.ts` | No gap expected; verify baseline |
| `src/lib/product-availability.ts` | Helper | `product-availability.test.ts` | No gap expected; verify baseline |
| `src/lib/product-category-options.ts` | Helper | `product-category-options.test.ts` | No gap expected; verify baseline |
| `src/lib/product-category-label.ts` | Helper | `product-category-label.test.ts` | No gap expected; verify baseline |
| `src/lib/format-price.ts` | Helper | `format-price.test.ts` | No gap expected; verify baseline |
| `src/lib/cn.ts` | Helper | `cn.test.ts` | No gap expected; verify baseline |
| `src/lib/fonts.ts` | Next font loader | — | Excluded by owner decision 3A |
| `src/store/filters-slice.ts` | Redux slice | `filters-slice.test.ts` | Extend to the full §8.4 matrix |
| `src/store/ui-slice.ts` | Redux slice | `ui-slice.test.ts` | Extend to the full §8.4 matrix |
| `src/store/product-draft-slice.ts` | Redux slice | `product-draft-slice.test.ts` | Extend to the full §8.4 draft/handoff matrix |
| `src/store/index.ts` | Redux store wiring | `store.test.ts` | Extend if the baseline shows an uncovered branch |
| `src/store/typed-hooks.ts` | Typed hooks | exercised by component suites | No branches; no direct test required |
| `src/store/StoreProvider.tsx` | Provider | exercised by route suites | No branches; no direct test required |
| `src/store/api/products-api.ts` | RTK Query slice + helpers | `products-api.test.ts` | Extend only for uncovered branches (e.g. error paths) |
| `src/store/api/cache-patch.ts` | Optimistic cache helper | `cache-patch.test.ts` | Extend to the rollback/undo matrix (§8.4) |
| `src/store/api/simulated-failure.ts` | Failure helper | `simulated-failure.test.ts` | Extend to the full boundary/normalization matrix |
| `src/app/products/(directory)/_lib/monogram.ts` | Helper | `monogram.test.ts` | Verify baseline |
| `src/app/products/(directory)/_lib/pagination.ts` | Helper | `pagination.test.ts` | Verify baseline |
| `src/app/products/(directory)/_lib/query-plan.ts` | Helper | `query-plan.test.ts` | Verify baseline |
| `src/app/products/(directory)/_lib/results-state.ts` | Helper | `results-state.test.ts` | Verify baseline |
| `src/app/products/(directory)/_lib/session-overlay.ts` | Helper | `session-overlay.test.ts` | Verify baseline |
| `src/app/products/(directory)/_lib/url-params.ts` | Helper | `url-params.test.ts` | Verify baseline |
| `src/app/products/(directory)/_lib/product-thumb.ts` | Helper | none (exercised indirectly via `ProductThumb` component tests) | New `product-thumb.test.ts` (`canRenderThumbnail` and className/size helpers) |
| `src/app/products/(directory)/_lib/sort-label.ts` | Helper | none | New `sort-label.test.ts` |
| `src/app/products/(directory)/_lib/view-options.ts` | Constants | exercised by `SegmentedView`/toolbar tests | No branches; no direct test required |

### 6.4 Test data and doubles

- Product and category fixtures stay in `src/testing/fixtures/products.ts` (194 products,
  `PRODUCT_TOTAL`) and `src/testing/fixtures/categories.ts` (24 categories). They mirror the raw
  DummyJSON shape (including `meta`, `dimensions` and the PII-like `reviewerEmail` field) but contain
  only synthetic test values. No real personal data is added.
- The wizard fixtures in this spec are form values (`ProductWizardFormValues` from
  `EMPTY_PRODUCT_FORM_VALUES` or the existing `FULL_VALUES` pattern). Valid baseline:
  title `Essence Mascara Lash Princess`, brand `Essence`, category `beauty`, description
  `A long enough product description for validation.`, price `9.99`, stock `99`, discount `10`,
  variation `{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "0" }`, weight `1`,
  dimensions `10/20/30`, fragile off. SKU invalid examples keep the Phase 2 rule set
  (`SKU-GR-1003`, `SKU-RE-1001`, lowercase, 3-digit and 5-digit suffixes).
- Draft fixtures use `schemaVersion: 1`, a full `values` object, `currentStep` 1–4 and a fixed ISO
  `savedAt` (`2026-12-17T10:00:00.000Z` pattern).
- Session identity is deterministic via `resetSessionProductSequenceForTests()` (call in
  `beforeEach`). Randomness in the mutation path is stubbed only through `vi.spyOn(Math, "random")`
  and restored after each test.
- `localStorage` state is cleared after each test; only key `stockroom.product-draft.v1` is used.
- The MSW request log (`getRequestLog()` / `getRequestRecords()`) is the source of truth for network
  assertions and is reset once in `src/testing/setup.ts` after each test.

### 6.5 Test taxonomy

| Level | Location | What it proves |
|---|---|---|
| Unit | `src/lib/*.test.ts`, `src/store/*.test.ts`, `src/store/api/*.test.ts`, route `_lib/*.test.ts` | Schema rules, helper branches, reducer and cache-patch state transitions |
| Integration (component + store + MSW) | `src/app/products/new/inventory-wizard-submit.test.tsx` and existing route integration suites | The real page components, shared wizard, Redux store and RTK Query mutation flow with MSW intercepting HTTP |
| Tooling contract | `src/testing/tooling.test.ts` (node) | `package.json` scripts, `vitest.config.ts` coverage scope and thresholds, MSW unhandled-frame guard, strict compiler flags |
| E2E | `e2e/**` (Playwright) | Untouched by Phase 3; already covers the wizard/ directory in a browser |

## 7. Backend implementation

None. Stockroom has no backend, database, authentication or server persistence in this phase.
`POST /products/add` is served at runtime by DummyJSON and in the test environment by the MSW node
server in `src/testing/msw/`. No route handler, Server Action, middleware or proxy change is part of
Phase 3. MSW handlers and fixtures are test-only modules under `src/testing/`; no application module
imports them (`npm run build` must not include them in the client bundle, which the existing import
boundary already guarantees).

## 8. Frontend implementation (test engineering)

### 8.1 Tooling and configuration

| File | Change |
|---|---|
| `package.json` | Add devDependency `"@vitest/coverage-v8": "5.1.2"`; add script `"test:coverage": "vitest run --coverage"`; in task T7 change `verify` to `npm run lint && npm run typecheck && npm run format:check && npm run test:coverage && npm run build && npm run verify:security` |
| `package-lock.json` | Lockfile update from `npm install --save-dev --save-exact @vitest/coverage-v8@5.1.2` |
| `vitest.config.ts` | Add `test.coverage`: `provider: "v8"`, `reportsDirectory: "coverage"`, `reporter: ["text", "text-summary", "json-summary"]`, `include`/`exclude` per §6.1, `thresholds` per §6.2 |
| `src/testing/tooling.test.ts` | Assert the `test:coverage` script exists, `verify` contains `npm run test:coverage` (and no longer the bare `npm run test` step), the coverage provider/scope/threshold config matches §6.1–§6.2, and `src/testing/setup.ts` keeps `onUnhandledFrame: "error"` |
| `AGENTS.md` | Gate section records `test:coverage` in the `verify` chain and the 80% scoped coverage target |
| `README.md` | Scripts table and testing notes add `npm run test:coverage` |

No change to `eslint.config.js`, TypeScript config, Next config or any runtime code. No new imports
of `@vitest/coverage-v8` exist in app code — it is invoked by the Vitest CLI only.

### 8.2 File layout and naming

- Unit test files stay colocated with their source as `<name>.test.ts(x)`, matching every existing
  suite (81 files before Phase 3).
- New unit suites: `src/lib/product-wizard-validation.test.ts`,
  `src/lib/product-wizard-steps.test.ts`,
  `src/app/products/(directory)/_lib/product-thumb.test.ts`,
  `src/app/products/(directory)/_lib/sort-label.test.ts`.
- Extended suites: `src/lib/product-wizard-schema.test.ts`,
  `src/lib/product-draft-storage.test.ts`, `src/lib/product-wizard-defaults.test.ts` (only if
  baseline shows a gap), `src/store/product-draft-slice.test.ts`, `src/store/filters-slice.test.ts`,
  `src/store/ui-slice.test.ts`, `src/store/store.test.ts`, `src/store/api/cache-patch.test.ts`,
  `src/store/api/simulated-failure.test.ts`, `src/store/api/products-api.test.ts` (only if gap),
  `src/testing/msw/handlers.test.ts`, `src/testing/tooling.test.ts`, and the existing helper suites
  listed in §6.3 only where the coverage report shows uncovered branches.
- New integration suite: `src/app/products/new/inventory-wizard-submit.test.tsx` (route-level, not
  under a private folder, so it can import the route module and shared wizard through public paths).
- Shared test helpers live in `src/testing/` (existing `render.tsx`, `setup.ts`,
  `msw/handlers.ts`, `msw/server.ts`, `fixtures/`). A local `errorMessages` helper stays inside
  `product-wizard-schema.test.ts`; if `product-wizard-validation.test.ts` needs the same collection,
  duplicate the small helper instead of creating a new shared module.
- One component per file / no `any` / no non-null assertions apply to test files too; use typed
  narrowing and `unknown` where needed. No `/* v8 ignore */` or `/* istanbul ignore */` comments.

### 8.3 Yup schema test matrix

Extend `src/lib/product-wizard-schema.test.ts` with an explicit table-driven matrix (group names in
the suite: SKU format, numeric bounds, fragile conditionals, step and full composition, draft
storage schema).

| Area | Cases to assert | Expected result |
|---|---|---|
| SKU format (variation `sku`) | `SKU-RED-1001`, `SKU-ABC-0000`, `SKU-ZZZ-9999` | Valid, trimmed value preserved |
| SKU invalid | `SKU-GR-1003`, `SKU-RE-1001`, `SKU-RE-10010`, `SKU-RED-100`, `sku-red-1001`, `SKU-red-1001`, `SKU-123-1001`, `""`, `"   "`, missing key | `variations[i].sku` → `Use SKU-XXX-0000` (empty also required) |
| SKU duplicate | same SKU twice; differing case (`SKU-RED-1001` / `sku-red-1001`); three rows with duplicate on rows 2–3; duplicate with surrounding whitespace; empty SKUs repeated | First occurrence allowed, later row gets `Duplicate SKU code` on `variations.<later>.sku` (empty SKU rows do not count as duplicates) |
| Price bounds | `"0"`, `"-1"`, `"abc"`, `" "` (after trim empty), `""`, `"Infinity"` (non-finite when typed as number string), missing | `price` → `Price must be greater than 0` |
| Price valid | `"0.01"`, `"9.99"`, `"12.345"` (no extra decimal cap per Phase 2 decision 18A) | Valid |
| Stock bounds | `"-1"`, `"1.5"`, `"0.5"`, `"abc"`, `""`, `" "` | `stock` → `Stock quantity must be a whole number, 0 or more` |
| Stock valid | `"0"`, `"1"`, `"99"` | Valid |
| Discount bounds | `"0"`, `"99"`, `""` (optional per Phase 2) | Valid |
| Discount invalid | `"100"`, `"-1"`, `"12.5x"`, `"abc"` | `discount` → `Discount must be between 0 and 99` |
| Shipping dimensions | weight/width/height/depth `"0"`, `"-2"`, `"abc"`, `""`, `" "` | Each path → `<Label> must be greater than 0`; valid positive values pass |
| Fragile conditionals | `requiresSpecialHandling: false` with disclaimer false and notes empty | Valid |
| Fragile on — failed fields | `true` + disclaimer false + notes `"short"` (5 chars) | `hazardousMaterialDisclaimer` → `Hazardous material disclaimer must be checked`; `specialShippingNotes` → `Shipping notes must be at least 10 characters` |
| Fragile on — boundaries | notes 9 chars vs exactly 10 chars (`"Handle carefully."` is 17; use `"123456789"` / `"1234567890"`), notes only whitespace | 9 fails with min-10 message; exactly 10 passes; whitespace-trimmed fails required/min |
| Fragile on — valid | disclaimer true + notes ≥ 10 | Valid |
| Fragile off — stray values | `false` with disclaimer true / notes `"x"` (hidden fields retained in form) | Valid (conditional rules do not apply) |
| Step composition | `basicInfoSchema`, `pricingStockSchema`, `shippingSchema` individually accept and reject their own fields; `productWizardSchema` rejects a combined invalid form and returns all step errors with `abortEarly: false` | Exact paths/messages from each field |
| Title/brand/category/description | title `""`/2/3/100/101 chars; brand `""`/whitespace; category `""`; description `""`/19/20 chars | Existing messages per Phase 2 (required/min/max) |
| Draft structural schema (`productDraftStorageSchema`) | valid v1 draft; wrong `schemaVersion`; `currentStep` 0/5; missing/extra field; non-strict JSON types; each string field with wrong type | Valid or `validateSync` throws (existing `product-draft-storage.test.ts` keeps its parse/read/write cases) |
| Validation helper (`product-wizard-validation.test.ts`) | valid → `[]`; step 1/2/3 issues; `collectWizardValidationIssues` across steps; path normalization `variations[0].sku` → `variations.0.sku`; duplicate path keeps first message; pathless inner error skipped; non-`ValidationError` rethrown; `firstInvalidPath` field order per step; variation row/key order; `variations` fallback when only the array-level test fails; step 4 → `null`; empty issues → `null` | Exact `ValidationIssue[]` and paths |

### 8.4 Redux slice and optimistic rollback test matrix

**`product-draft-slice.test.ts`** — add/confirm each transition:

- initial state (`savedDraft: null`, `pendingCreate: null`, `sessionLocalCreated: false`).
- `hydrateDraft(draft)` stores the draft; `hydrateDraft(null)` clears only the draft, preserving
  `pendingCreate` and `sessionLocalCreated`; `saveDraft` replaces an existing draft (step 2 → step 4).
- `discardDraft` clears only `savedDraft` (handoff and session flag survive).
- `queueCreate`: first payload stored; second payload ignored (state equal, identity or deep equal);
  works while a draft exists; `clearPendingCreate` clears only the handoff; `queueCreate` after clear
  accepts the next payload.
- `completeCreate`: clears `savedDraft` and `pendingCreate`, sets `sessionLocalCreated: true`; flag
  survives subsequent `queueCreate`, `clearPendingCreate`, `discardDraft`, `hydrateDraft(null)`,
  `saveDraft`, `completeCreate` repeated.
- selectors: `selectSavedDraft`, `selectPendingCreate`, `selectSessionLocalCreated`,
  `selectDraftTitle` (trimmed title, blank/whitespace/absent → `Untitled product`).
- Reducer purity: repeated dispatch produces equal state; no mutation of the input payload.

**`filters-slice.test.ts`** — add/confirm every branch:

- initial default state.
- `hydrateFromUrl` applies all fields (page floored and min 1); no-ops on equal values; replaces a
  populated state with different values (including `null` category/sort and search reset).
- `setSearch` trims leading/trailing whitespace, sets page 1 from any page, accepts `""`.
- `setCategory` same value → none (page preserved); different value or `null` → page 1; from `null`
  to slug → page 1.
- `setSort` changes without changing page; same value no-op; `null` clears.
- `setPage`: positive integer accepted; `0`, negative, non-integer, `NaN` rejected (state
  unchanged).
- `clampPage`: reduces when above max; floors non-integer max; ignores max below 1 (clamps to 1);
  leaves lower/equal pages unchanged.
- `clearFilters` returns initial values.
- selectors `selectFilters`, `selectFilterPage`.

**`ui-slice.test.ts`** — initial `viewMode: "table"`; `setViewMode("cards")`; same mode no-op;
selector `selectViewMode`.

**`store.test.ts`** — store shape keys are exactly `filters`, `ui`, `draft`, `sessionEdits`, `api`; initial state for
each slice (`sessionEdits` is `{ byId: {} }`); dispatching a filter action leaves `ui`/`draft`/`sessionEdits` untouched; independent store per
`makeStore()` call; draft actions reachable through the composed reducer.

**`cache-patch.test.ts` / `simulated-failure.test.ts`** — optimistic rollback states:

| Case | Assertion |
|---|---|
| `patchProductUpdate` across cached lists | Every list containing the row is patched in place; values updated; unrelated rows untouched; `undo()` restores every list and their totals |
| `patchProductUpdate` category move | Category-cache entry whose slug no longer matches removes the row and decrements its total; `undo()` restores row, position and total |
| `patchProductUpdate` no cached match | Returned `undo()` is a no-op |
| `patchProductDelete` | Removes from every cached list, decrements totals; `undo()` restores row, position and total (both positive and negative ids) |
| `patchProductCreate` | Prepends to the cached default first page without dropping rows, increments total; `undo()` restores exact previous rows and total |
| `patchProductCreate` no-op branches | Row already present → no-op; no default page cached or only sorted pages cached → no-op; `undo()` safe to call |
| `drawMutationFailure` | `0` and `0.199` → true; `0.2` and `1` → false (boundary at rate 0.2) |
| `simulateSessionMutation` | Rejects once with `{ kind: "simulated" }` below threshold without a network call; resolves value on a microtask at/above threshold; injected random called exactly once |
| `normalizeApiError` | Pass-through for all three `ApiError` kinds; HTTP status with/without message from `data.message`; `FETCH_ERROR`/`TIMEOUT`/`PARSING_ERROR` with/without `error` text; unknown object with `message`; unrecognized primitive → `{ kind: "network" }` |
| Hook rollback (`use-product-mutations.test.tsx`, only uncovered branches) | Optimistic row/pending state on start; `patch.undo()` + pending clear on simulated/HTTP/network failure; create retains `savedDraft`; Retry reuses the same identity/payload and runs one request (zero for session-local); success clears pending and shows success toast |

### 8.5 MSW wizard submission integration suite

New file: `src/app/products/new/inventory-wizard-submit.test.tsx`. It uses React Testing Library
(`renderWithStore` from `src/testing/render.tsx`), the real `NewProductPage` and directory page
modules, the shared `makeStore()`, mocked `next/navigation` (same `nav` hoisted pattern as
`inventory-create.test.tsx`), the MSW node server from `src/testing/setup.ts`, `API_ORIGIN`,
`getRequestLog`, `getRequestRecords`, `resetRequestLog`, `resetSessionProductSequenceForTests`, and
`EMPTY_PRODUCT_FORM_VALUES` / `toProductRequest`.

Scenario matrix:

| Scenario | Steps | Assertions |
|---|---|---|
| Happy path (full wizard submit) | Render `/products/new`; fill Step 1 (title, brand, category listbox, description), Step 2 (price, stock, discount, one valid variation), Step 3 (weight, width, height, depth, fragile off), review Step 4; click `Save product`; render `/products` with the same store and `page=1` | One recorded POST `/products/add` with body equal to `toProductRequest(values)`; 201 partial echo ignored; queued session row appears, then session row committed with derived negative id and `CAT-BRD-TITLE-NNN` SKU; draft cleared from Redux and `localStorage`; `router.push` once with `/products?page=1`; no extra GET beyond priming + categories; success toast |
| Fragile-on payload | Same as above with `requiresSpecialHandling` checked, disclaimer checked, notes ≥ 10 chars; variation SKU verified | POST body includes `requiresSpecialHandling: true`, `hazardousMaterialDisclaimer: true`, trimmed `specialShippingNotes`; validity gate sends no POST when disclaimer is unchecked until fixed on Step 3 |
| Validation gate | Complete Steps 1–3, go to Review via restored invalid state where possible (or submit an invalid Step 3 draft via localStorage resume); click `Save product` | Zero POSTs; invalid step is focused/rendered; draft retained; no navigation |
| Simulated 20% failure + Retry | Stub `Math.random` below 0.2 for the first draw; Save; then stub passing and click toast `Retry` | First: zero POST, optimistic row removed, total 194, draft retained, error toast with `Couldn't create product` / `Your draft is still saved in this tab. Try again.`; Retry: exactly one POST with the same body, row commits, draft cleared, success toast |
| HTTP 500 failure | `server.use` POST → `new HttpResponse(null, { status: 500 })`; Save | One POST recorded; rollback row/total; draft retained; error toast + `Retry`; no second POST until Retry; Retry with default handler succeeds with one POST |
| Network failure | `server.use` POST → `HttpResponse.error()`; Save | Same assertions as HTTP 500, error normalized as network |
| Priming failure | `server.use` priming GET → 500 before Save | Step 4 shows inline `Couldn't load the directory. Try again.` + `Retry`; Save disabled; zero POST; Retry with default handler restores Save and allows submission |
| Rapid double-click Save | Click `Save product` twice before navigation/handoff resolves | One queued create, one POST (or none while pending); Save disabled while pending; no double navigation |

No test asserts against the live `https://dummyjson.com` origin; the MSW handler intercepts
`POST ${API_ORIGIN}/products/add`. The suite does not duplicate the pre-seeded handoff cases
already covered in `inventory-create.test.tsx`; it owns the blank-wizard-through-Save path and the
failure overrides for that path.

### 8.6 Helper gap closure

Direct suites required by this spec (new files):

| New test file | Targets | Cases |
|---|---|---|
| `src/lib/product-wizard-validation.test.ts` | `collectStepValidationIssues`, `collectWizardValidationIssues`, `firstInvalidPath`, `PRODUCT_WIZARD_STEP_FIELDS` | See §8.3 validation-helper row |
| `src/lib/product-wizard-steps.test.ts` | `stepState` | `step < current` → `completed`, `step === current` → `current`, `step > current` → `later` for steps 1–4 |
| `src/app/products/(directory)/_lib/product-thumb.test.ts` | `canRenderThumbnail`, `thumbBoxClassName`, `thumbInitialsClassName`, `thumbImageSize` | Empty/whitespace URL → false; malformed URL → false; `http://cdn.dummyjson.com/...` → false; `https://evil.example/...` → false; `https://cdn.dummyjson.com/...` → true; trailing/leading whitespace accepted after trim; every variant (`row`, `phone`, `card`) returns the expected class tokens and image size string; optional `className` is merged |
| `src/app/products/(directory)/_lib/sort-label.test.ts` | `sortLabelFor` | Every `SortOption` value returns its label; `null` returns `Default`; unknown value falls back to `Default` |

After the baseline coverage run, any file listed as "Verify baseline" or "Extend only if gap" in
§6.3 with a branch below the 80% aggregate gets a focused case in its existing suite in the same
task family (T2–T5). Files with no branches (`product-wizard-variations.ts`, `view-options.ts`,
`typed-hooks.ts`, `StoreProvider.tsx`) do not get standalone tests.

### 8.7 Test hygiene rules

- No `it.skip`, `describe.skip`, `it.only` or `describe.only` anywhere in `src/**/*.test.*`.
- No `vi.useFakeTimers()` without restoring in `afterEach` (`src/testing/setup.ts` already calls
  `vi.useRealTimers()`); no timers left running across tests.
- `vi.spyOn(Math, "random")`, `vi.restoreAllMocks()` and session-sequence resets (`beforeEach`) in
  any suite that exercises create/simulated failure; tests must pass in isolation and in file order.
- MSW overrides use `server.use(...)`; `setup.ts` calls `server.resetHandlers()` and
  `resetRequestLog()` after every test.
- Queries use accessible roles and labels (`getByRole`, `findByRole`, `getByLabelText`); no
  `container.querySelector` for assertions when a role/label query exists.
- Use `waitFor`/`findBy*` around async RTK Query transitions; avoid arbitrary `setTimeout` sleeps.
- Test titles name the rule and the expected outcome (`"rejects a duplicate SKU case-insensitively on
  the later row"`), not the implementation detail.
- No `any`, no non-null assertions, no `/* v8 ignore */`/`/* istanbul ignore */`, no changes to
  app source to make a test easier.
- Stabilized in T8 (2026-12-18) the observed intermittent full-suite failure in
  `src/app/products/(directory)/_components/ProductsDirectory.test.tsx` (GET count 5 where the
  test expects `getsBefore` = 2): diagnosis confirmed candidate (a) — in-flight GETs leaked from
  earlier tests in the same file (`GET /products/categories`, `GET /products?limit=12&skip=0`,
  `GET /products/search?q=phone&limit=12&skip=0`) landed in the request log after the per-test
  reset under full-suite load. Fix lives in `src/testing/setup.ts`: active `fetch` calls are
  tracked around the MSW-intercepted fetch, and `afterEach` waits for in-flight requests to settle
  before resetting handlers and the request log, with the request log also reset in `beforeEach`;
  the expected GET counts were not loosened. Under coverage parallel load the sibling
  `inventory-browse.test.tsx` `findByText` waits at lines 288/302 were raised from 3 s to 10 s with
  a 15 s per-test timeout (assertions unchanged). Evidence: three consecutive full `npm run
  verify` runs passed (2026-12-18) and the file passes 16/16 in isolation.
- T8 follow-up (2026-12-18): a user-reported full-coverage run failed 8 tests in
  `ProductsDirectory.test.tsx`, including `HookTimeoutError` on the setup `afterEach`. Root cause:
  the settle loop reset its 1 s wait each cycle, so a held delayed POST promise left
  `inFlightRequests > 0` forever, the hook timed out before `server.resetHandlers()` and
  `resetRequestLog()` ran, and the held handler leaked into later tests (cascading missing
  `Product created` / `Product deleted` toasts). Fixed in `src/testing/setup.ts`: one 1000 ms
  deadline for settle, exits even when requests remain pending, removes waiters on timeout, and
  resets handlers/logs in `finally`. `ProductsDirectory.test.tsx` sets Testing Library
  `asyncUtilTimeout` 5 s and `describe("ProductsDirectory", { timeout: 15000 }, …)`; no
  assertions changed. Evidence: the three affected suites pass 34/34 in isolation; four of five
  consecutive full `npm run test:coverage` runs exited 0 (41/37/38/37 s; totals 98.16% / 96.35% /
  98.83% / 99.44%) and the fifth failed only the pre-existing `inventory-browse.test.tsx`
  stale-range test (`/^1–12 of/` after category hydration; the speculative settled-range edit was
  reverted at owner direction); a full `npm run verify` run exited 0 (49 s, coverage 35.19 s).

### 8.8 Visual, accessibility and performance

No UI, layout, copy, route, component or style change. There is no visual or axe impact from Phase
3 and no Playwright change. The only performance concern is test-suite runtime (§9.7): coverage
instrumentation runs in the same Vitest process and must not add worker pools or new test
environments beyond the existing jsdom default and the single node tooling file.

## 9. Cross-cutting

### 9.1 Dependencies

- Add exactly one devDependency: `@vitest/coverage-v8` pinned to `5.1.2`, matching the installed
  `vitest@5.1.2` peer range (same pinning policy as ESLint/TypeScript in `AGENTS.md`). Command:
  `npm install --save-dev --save-exact @vitest/coverage-v8@5.1.2`.
- No runtime dependency is added or changed; `react`, `next`, `@reduxjs/toolkit`, `yup` and the
  rest of `dependencies` stay as-is.
- No change to `package.json` `engines` (Node >= 22), module type, or build scripts.

### 9.2 Secrets and configuration

- No environment variables or secrets. Tests use the existing fixed `API_ORIGIN` constant
  (`https://dummyjson.com`) with MSW intercepting all requests.
- `coverage/` is already in `.gitignore` and ESLint's ignore list; reports are local artifacts, never
  committed. No coverage service token or upload configuration exists.
- `vitest.config.ts` is the single source of truth for coverage scope/thresholds; `src/testing/tooling.test.ts`
  asserts it so drift is caught by `npm run test`.

### 9.3 Security

- No change to `src/proxy.ts`, CSP, headers, proxying or client/server boundaries. No new route.
- Test fixtures keep the existing synthetic DummyJSON shape; no live credentials, tokens or personal
  data are added. The `reviewerEmail`-like field in product fixtures is existing synthetic test data,
  not real PII.
- `npm run verify:security` stays in the gate (secret scan, security headers check, `npm audit`); the
  new devDependency is the only supply-chain change and must clear `npm audit` at the pinned
  version. If the audit reports an advisory for `@vitest/coverage-v8@5.1.2`, do not override or
  suppress it silently: stop and report the finding for an owner decision.

### 9.4 PII, storage and privacy

- Tests interact with `localStorage` only under key `stockroom.product-draft.v1`, matching the
  Phase 2 exception; suites clear the key and `setup.ts` cleans up after each test. No cookies,
  `sessionStorage`, IndexedDB or network exfiltration.
- Draft content is never logged by the tests; assertion failure output may include fixture values,
  which are synthetic.
- Coverage JSON contains source file paths and line numbers only, no user data.

### 9.5 Rate limits, retries and failure behavior

- MSW removes all dependence on the DummyJSON origin, so tests cannot trigger the API's rate limits
  (including the 404 for `GET /products/add` at the origin). Failure tests use handler overrides and
  stubbed randomness; no retry loop with real backoff is added.
- The app's 20% simulated failure and its Retry flow are tested deterministically through
  `vi.spyOn(Math, "random")` and handler overrides; no flaky random assertions without stubs.

### 9.6 Observability and failure reporting

- Test failures must point at the exact path/message or cache state; assertions use explicit
  expected objects/strings rather than truthiness.
- The coverage text summary and `coverage/coverage-summary.json` are the observability artifact for
  the 80% target. If `npm run test:coverage` fails only on thresholds, the task report includes the
  summary table and the files below threshold.
- If a Phase 3 test exposes a real product bug, it is recorded in §13 as a blocking finding and the
  spec is amended before app code is touched.

### 9.7 Performance budget

- `npm run test` stays at or below 30 seconds on the development machine (baseline 18.06 s for 81
  files / 448 tests).
- `npm run test:coverage` stays at or below 90 seconds for the full suite with v8 instrumentation.
  Thresholds are not enforced in config for wall-clock time; the budget is checked in the manual
  verification of T1 and T8 and reported.
- No new test environment pool, no browser-mode MSW, no image snapshots; `coverage/` does not affect
  `next build` output.

## 10. Acceptance criteria

| ID | Criterion |
|---|---|
| AC1 | `package.json` devDependencies contain `@vitest/coverage-v8` at `5.1.2`; the `test:coverage` script exists and runs `vitest run --coverage`; `vitest.config.ts` configures provider `v8`, reporters `text`, `text-summary`, `json-summary`, and the reports directory `coverage` |
| AC2 | Coverage `include` is exactly `src/lib/**`, `src/store/**`, `src/app/products/**/_lib/**`; `exclude` contains `src/lib/fonts.ts` and `**/*.test.{ts,tsx}`; `src/testing/**` and route component/hook files outside `_lib` are absent from the coverage report |
| AC3 | Coverage thresholds are 80 for statements, branches, functions and lines over the scoped aggregate; `npm run test:coverage` exits 0 with all four at ≥ 80%, and a deliberately raised threshold (`--coverage.thresholds.lines=100`) exits non-zero, proving enforcement |
| AC4 | The Yup schema matrix in §8.3 exists in `product-wizard-schema.test.ts` and `product-wizard-validation.test.ts`: SKU format/valid/invalid/duplicate, price and stock/discount/shipping bounds, fragile conditional logic and boundaries, step/full composition, and draft structural rejection each has a direct assertion with the exact path and message |
| AC5 | The Redux/optimistic matrix in §8.4 exists across `product-draft-slice.test.ts`, `filters-slice.test.ts`, `ui-slice.test.ts`, `store.test.ts`, `cache-patch.test.ts`, `simulated-failure.test.ts` (and `use-product-mutations.test.tsx` for any uncovered hook rollback branch): every listed reducer, selector, boundary and undo/rollback state is asserted |
| AC6 | `src/app/products/new/inventory-wizard-submit.test.tsx` drives a blank Step 1 wizard through Steps 1–4, clicks `Save product`, navigates to `/products?page=1`, and MSW intercepts `POST https://dummyjson.com/products/add` through the existing handler; it asserts exactly one recorded POST with the exact `toProductRequest` body, the 201 partial echo being ignored, the posted session row, the draft clear, `router.push` called once, the success toast, and no extra GET beyond priming + categories |
| AC7 | The same suite proves the failure branches: simulated 0.2 draw (zero POST, rollback, draft retained, toast + Retry with the same payload), HTTP 500 override and `HttpResponse.error()` override (one failed POST, rollback, retained draft, Retry → one successful POST), priming 500 (inline Retry, Save disabled, zero POST), and rapid double-click (one handoff/POST) |
| AC8 | `src/testing/msw/handlers.test.ts` asserts the `POST /products/add` 201 partial echo, the recorded body, and that no GET handler exists for `/products/add`; `src/testing/tooling.test.ts` asserts `server.listen({ onUnhandledFrame: "error" })` remains in `src/testing/setup.ts`; no test in the suite contacts the live DummyJSON origin |
| AC9 | Helper tests exist in `src/lib/product-wizard-validation.test.ts`, `src/lib/product-wizard-steps.test.ts`, `src/app/products/(directory)/_lib/product-thumb.test.ts` and `src/app/products/(directory)/_lib/sort-label.test.ts` covering the §8.6 cases, and any scoped helper file below the threshold causes additional cases in its existing suite |
| AC10 | `npm run verify` runs `lint`, `typecheck`, `format:check`, `test:coverage`, `build`, `verify:security` in that order; `npm run test` remains a coverage-free script; `src/testing/tooling.test.ts` asserts the verify chain and coverage config; `AGENTS.md` and `README.md` document the new gate and coverage target |
| AC11 | The full gate passes with actual output recorded: `npm run verify` exits 0; no test file contains `.skip` or `.only`; no new ESLint disable comments or `v8 ignore`/`istanbul ignore` comments are introduced |
| AC12 | No application runtime code is modified except the owner-approved T6a exception (decision 7A): the one-hook synchronous `submittingRef` guard in `src/app/products/new/_hooks/use-new-product-submit.ts` plus its unit test, recorded in §13. All other changes touch only `package.json`, `package-lock.json`, `vitest.config.ts`, test files, `src/testing/**` and docs (`AGENTS.md`, `README.md`, this spec); `next build` output and the client bundle are unchanged apart from lockfile metadata |
| AC13 | Tests are deterministic: `Math.random` stubs and session sequence resets are restored per suite; `localStorage` and MSW request logs are cleaned after each test; the new suite passes when run alone (`npx vitest run src/app/products/new/inventory-wizard-submit.test.tsx`) and as part of the full suite, in both file orders; the observed `ProductsDirectory.test.tsx` GET-count flake is investigated and stabilized per §8.7 in T8, with three consecutive full-suite runs recorded |
| AC14 | Performance budget met: `npm run test` ≤ 30 s (baseline 18.06 s); `npm run test:coverage` ≤ 90 s; both measured in the T1 baseline and the final verification and reported in the task output |
| AC15 | Documentation is in sync: `AGENTS.md` gate lists `test:coverage`, the coverage scope/thresholds and the no-live-network rule; `README.md` scripts table and testing notes list `npm run test:coverage`; this spec's §13 review record is closed with the owner decisions recorded and `status: approved` |

## 11. Test plan

Phase 3 tests its own testing infrastructure as follows:

### Automated (run by `npm run test` / `npm run test:coverage`)

- `src/testing/tooling.test.ts` (node environment) asserts the package scripts (`test:coverage`,
  `verify` chain order), the coverage provider/scope/threshold configuration in `vitest.config.ts`,
  and the MSW `onUnhandledFrame: "error"` setting in `src/testing/setup.ts`. Before T1/T7 edits these
  assertions fail (RED), after the config changes they pass (GREEN).
- `src/testing/msw/handlers.test.ts` extends the existing MSW contract tests with the
  `POST /products/add` echo/record checks and the absence of a GET handler on that path.
- All new and extended unit suites from §8.3–§8.6 run inside the default jsdom/Vitest setup with
  `server.listen({ onUnhandledFrame: "error" })`, so any unmocked network call fails the suite.
- The new integration suite `inventory-wizard-submit.test.tsx` is the end-to-end-in-Vitest proof
  required by Feature 3; its MSW request-log assertions prove the interception is real (not a
  stubbed module).

### Command-level verification (run in task T1 baseline, T7, and T8 final)

```bash
# Full suite and coverage thresholds
npm run test:coverage

# Enforcement check: a deliberately impossible line threshold must exit non-zero
npx vitest run --coverage --coverage.thresholds.lines=100
# expected: non-zero exit, threshold error for lines

# The six-command gate (test step is now test:coverage)
npm run verify

# Fast, coverage-free suite still works
npm run test

# No focused or skipped tests
grep -rnE "\.(skip|only)\s*\(" src --include="*.test.ts" --include="*.test.tsx" || echo "none"
```

- Read the `coverage/coverage-summary.json` totals and the per-file table: confirm only scoped files
  appear, all four aggregates are ≥ 80, and the files in §6.3 that had gaps now show covered
  branches.
- Run the new integration suite alone and as part of the full run to confirm order independence
  (`npx vitest run src/app/products/new/inventory-wizard-submit.test.tsx`, then `npm run test`).
- Record the wall-clock durations for `npm run test` and `npm run test:coverage` against the §9.7
  budget.

### Manual verification (before reporting T8 complete)

1. `git status` / `git diff --stat` shows only test tooling, test files, `src/testing/**`,
   `package-lock.json` and docs; no app component, route, hook or style is touched.
2. Open `coverage/coverage-summary.json` and confirm the scope matches §6.1 exactly (no
   `src/testing`, no route components/hooks outside `_lib`, no `src/lib/fonts.ts`).
3. Confirm `src/testing/setup.ts` still starts MSW with `{ onUnhandledFrame: "error" }` and resets
   handlers and request logs after each test.
4. Confirm the new integration suite's POST assertions inspect the request body captured by
   `getRequestRecords()` and that no `dummyjson.com` request leaves the process (MSW handles all
   frames; a deliberate unknown request test or the existing unhandled-frame guard proves it).
5. Confirm `AGENTS.md` and `README.md` describe `test:coverage`, the 80% scoped target and the
   no-live-network rule, and that `src/testing/tooling.test.ts` matches the real scripts.
6. Stability check: run the full suite at least twice and record both results in the T8 report,
   including the `ProductsDirectory.test.tsx` GET-count case from §8.7 (a single older flaky run
   must not be reported as a pass without the repeat-run evidence).

### Cases not applicable in Phase 3

- Playwright/axe and responsive/visual checks: no UI change; existing `e2e/**` suites are untouched.
- Lighthouse/Web Vitals and bundle-size checks: no runtime or route change; `npm run build` remains
  part of `verify` and its output must be unchanged.
- Browser-mode MSW worker, coverage upload, mutation testing, snapshot tests, per-file coverage
  thresholds: explicitly out of scope (§2).
- Contract tests for a backend: none exists in this repo.

## 12. Task breakdown

Ordered; each task is independently mergeable and reviewable, names its files and the acceptance
criteria it satisfies, and is gated on its own approval before starting and its own commit
approval after the diff review. Dependencies are listed in the last column. No task changes app
runtime code.

| # | Task | Files touched | Acceptance criteria | Depends on |
|---|---|---|---|---|
| 1 | Add coverage tooling and scoped thresholds (owner 1A, 3A, 4A): install exact-pinned `@vitest/coverage-v8@5.1.2`, add `test:coverage` script, configure v8 provider with the scoped `include`/`exclude` and 80 thresholds; update tooling contract; capture the pre-test baseline coverage report and durations | `package.json`, `package-lock.json`, `vitest.config.ts`, `src/testing/tooling.test.ts` | AC1, AC2, AC3 (config part), AC10 partial, AC14 partial, AC15 partial | None |
| 2 | Complete Yup schema test matrix plus validation helper direct suite (owner 5A scope for schema): extend SKU/price/stock/discount/shipping/fragile/step/full cases in the existing schema suite; add `product-wizard-validation.test.ts`; extend draft-storage and defaults suites only for baseline gaps | `src/lib/product-wizard-schema.test.ts`, `src/lib/product-wizard-validation.test.ts` (new), `src/lib/product-draft-storage.test.ts`, `src/lib/product-wizard-defaults.test.ts` (gap only) | AC4, AC9 (validation helper), AC3 partial | 1 |
| 3 | Complete Redux draft/filter/ui slice and store tests per the §8.4 reducer/selector matrix (draft save/hydrate/discard/queue/clear/complete, filters branches, ui no-op, store shape) | `src/store/product-draft-slice.test.ts`, `src/store/filters-slice.test.ts`, `src/store/ui-slice.test.ts`, `src/store/store.test.ts` | AC5 (draft/filter/ui/store part) | 1 |
| 4 | Complete optimistic rollback state tests: cache-patch apply/undo, simulated failure boundaries/normalization, API helper error branches, and any unasserted hook rollback/retry branch | `src/store/api/cache-patch.test.ts`, `src/store/api/simulated-failure.test.ts`, `src/store/api/products-api.test.ts` (gap only), `src/app/products/(directory)/_hooks/use-product-mutations.test.tsx` (gap only) | AC5 (rollback part) | 1 |
| 5 | Close helper-function test gaps from the baseline: new direct suites for wizard steps, product thumb helpers and sort label; extend existing `_lib`/`lib` helper suites only where the coverage report shows uncovered branches | `src/lib/product-wizard-steps.test.ts` (new), `src/app/products/(directory)/_lib/product-thumb.test.ts` (new), `src/app/products/(directory)/_lib/sort-label.test.ts` (new), plus existing helper test files listed in §6.3 only when the baseline shows a gap | AC9 (remaining helpers), AC3 partial | 1 |
| 6 | Complete MSW handler contract coverage and add the wizard submission integration suite with failure overrides per owner 5A: POST echo/record/no-GET contract, setup guard assertion, blank Step 1 → Step 4 → Save flow, simulated/HTTP/network/priming failures, double-click | `src/testing/msw/handlers.test.ts`, `src/testing/tooling.test.ts` (setup option assertion), `src/app/products/new/inventory-wizard-submit.test.tsx` (new) | AC6, AC7, AC8, AC13 | 1 |
| 6a | Owner-approved T6a exception (decision 7A): fix the rapid double-click Save defect exposed by T6 — add a synchronous `submittingRef` guard in `useNewProductSubmit` (checked after schema validation before draft write, identity allocation, queue and navigation) so batched clicks allocate one session identity, queue one handoff and navigate once; add the batched double-submit unit test; record the finding in §13 | `src/app/products/new/_hooks/use-new-product-submit.ts`, `src/app/products/new/_hooks/use-new-product-submit.test.tsx`, this spec | AC6, AC7, AC12 (owner-approved exception) | 6 |
| 7 | Wire the coverage gate and document the testing contract per owner 2A: replace the `test` step in `verify` with `test:coverage`, update scripts/verify assertions, and record the gate, scope, thresholds and no-live-network rule in docs | `package.json`, `src/testing/tooling.test.ts`, `AGENTS.md`, `README.md` | AC10, AC15, AC14 partial | 1 |
| 8 | Final verification and cleanup: run `npm run verify` (now with coverage), review `coverage/coverage-summary.json` against §6.1–§6.3, close any threshold gap with focused cases inside the owning task's files, stabilize the observed `ProductsDirectory.test.tsx` GET-count flake per §8.7, confirm durations against §9.7 and record three consecutive full-suite runs, remove any leftover scratch output; no new scope | Files with remaining coverage gaps reported by verification, `src/testing/setup.ts` (request settling isolation per §8.7), `src/app/products/(directory)/_components/ProductsDirectory.test.tsx` (timing hardening only in the T8 follow-up; request-log isolation fix is in setup.ts), `src/app/products/(directory)/inventory-browse.test.tsx` (load timeout only), scratch cleanup; no new feature scope | AC3, AC11, AC12, AC13, AC14 | 1–7 |

Task workflow (approval-gated delivery): each task starts only after its own overview approval; the
task is worked to green in one pass (for tooling tasks T1/T7, write the failing `tooling.test.ts`
assertion first, then make it pass; for test-matrix tasks T2–T6, add the failing/absent coverage
case first and then confirm the assertion passes with the existing app behavior, or stop and report
a product defect), the diff and actual command output are presented and the owner reviews it, and
only an explicit approval leads to that task's own commit. A commit approval is not permission to
start the next task.

## 13. Review record

This spec is `approved`; the owner approved owner decisions 1A–6A on 2026-12-18 and decision 7A
(T6a exception) during T6, and they are locked as the Phase 3 source of truth. Implementation tasks
T1–T8 (with T6a) start only after each task's own overview approval, in order, under the
task-gated delivery rules.

### Owner decisions (locked 2026-12-18)

| Decision | Approved choice | Effect |
|---|---|---|
| **1A** Coverage provider and script | Add exact-pinned `@vitest/coverage-v8@5.1.2`; `npm run test:coverage` = `vitest run --coverage` with `text`, `text-summary`, `json-summary` reports | Test-only devDependency; no runtime or bundle change |
| **2A** Gate wiring | Replace `test` with `test:coverage` in `npm run verify`; keep `npm run test` as the fast coverage-free script; update `AGENTS.md`/`README.md`/tooling test | The six-command gate enforces the 80% thresholds; one suite run per verify |
| **3A** Coverage scope | Include `src/lib/**`, `src/store/**`, `src/app/products/**/_lib/**`; exclude `src/lib/fonts.ts` and `**/*.test.{ts,tsx}`; `src/testing/**` not counted | Matches "validation schemas, helper functions, Redux slices"; no components/hooks crowding the number |
| **4A** Thresholds | ≥ 80% for statements, branches, functions and lines on the scoped aggregate; no per-file floor | Meets the Feature 3 "> 80%" target; avoids hand-waving over a single low-coverage helper |
| **5A** MSW suite shape | New `inventory-wizard-submit.test.tsx` owning blank-wizard-through-Save and failure overrides; leave `inventory-create.test.tsx` as-is | One clear Feature 3 integration test; no duplicated handoff scenarios |
| **6A** No app behavior changes in Phase 3 | Any exposed product defect becomes a blocking finding and spec amendment instead of an in-phase app patch | Keeps Phase 3 test-only and the commit history task-sized |
| **7A** T6a rapid-submit exception | Approved 2026-12-18 during T6: fix the double-click Save re-entrancy defect with a synchronous `submittingRef` guard in `useNewProductSubmit`, a batched double-submit unit test and a §13 finding; supersedes the "no source changes" scope for this one defect only | Phase 3 stays test-only otherwise; defect is closed in T6a |

### Reviewer record

| Reviewer | Severity | Finding | Resolution |
|---|---|---|---|
| frontend-senior | — | Draft authored against the live repository: 81 test files / 448 tests passing at 2026-12-18; `vitest.config.ts` has no coverage block; `@vitest/coverage-v8` absent from `node_modules`; `coverage/` already gitignored; no CI config present; MSW 3.0.11 uses `onUnhandledFrame`, not `onUnhandledRequest`, so `src/testing/setup.ts` is correct as written | No blocking findings. Owner approved decisions 1A–6A on 2026-12-18; status `approved` |
| frontend-senior | Major (observed) | On 2026-12-18 three full-suite runs failed one test each in `ProductsDirectory.test.tsx` (three different create/delete tests) with the identical assertion: expected 2 GET log entries, received 5; the file passes in isolation (16/16) and one repeat full `npm run test` passed 81 files / 448 tests. This blocks AC13's determinism claim and may hide either leaked in-flight GETs from earlier tests or a real duplicate-request defect | Added to §8.7, §11 and task T8: diagnose leaked-request isolation vs genuine duplicate GETs; fix isolation without loosening the expected count, or amend as a blocking finding if app behavior is wrong. AC13 updated. This is a pre-existing issue, not introduced by this spec |

| frontend-senior (T6 verification) | Blocking | Rapid double-click on `Save product` (two batched clicks in one act) called `router.push` twice and consumed two session identities: `useNewProductSubmit.handleSubmit` guarded on render-scoped `pendingCreate`/`handoffPending` values that are stale before re-render (line 41), so each click passed, allocated an identity at line 54 and pushed at line 59; `queueCreate` kept only the first handoff | Fixed in T6a per approved decision 7A: added `submittingRef = useRef(false)` in `useNewProductSubmit`, checked in the guard and set after schema validation; new unit test asserts one push, one pending id `-1` and next sequence `-2`; T6 integration suite double-click test passes. §2 amendment, §12 row 6a, AC12 updated on 2026-12-18 |

| frontend-senior (T8 follow-up) | Blocking (observed) | User-reported full-coverage failure: `ProductsDirectory.test.tsx` failed 8 tests, including `HookTimeoutError` at `src/testing/setup.ts:75` and cascading missing `Product created` / `Product deleted` toasts; attached output showed a 5 s `TestTimeoutError` on `consumes a pending create once…` and a 10 s hook timeout on `afterEach` with total duration 87.48 s. Diagnosis: `settleInFlightRequests()` reset its 1 s budget every cycle; when a test timed out while a delayed POST promise was still held, the hook looped indefinitely on `inFlightRequests > 0`, timed out at 10 s, and skipped `server.resetHandlers()`/`resetRequestLog()`, leaking the handler into later tests. The default 5 s test timeout and 1 s RTL async wait let a load-starved `ProductsDirectory` test hit the test timeout first. The earlier speculative edits to `inventory-browse.test.tsx` (settled range) and `inventory-wizard-submit.test.tsx` (timeouts) were reverted at owner direction; those files remain as committed in `c30cccb`. | Fixed: `src/testing/setup.ts` uses one 1000 ms deadline for settle, exits even when requests remain pending, removes waiters on timeout, and resets handlers/request log in `finally`; `ProductsDirectory.test.tsx` sets `configure({ asyncUtilTimeout: 5000 })` and `describe("ProductsDirectory", { timeout: 15000 }, …)`. No assertions, app code or config changed. Verification after revert: three suites 3 files / 34 tests pass; five consecutive full `npm run test:coverage` runs — 4 exited 0 (41/37/38/37 s; 86 files / 502 tests; totals 98.16% / 96.35% / 98.83% / 99.44%), the 5th exited 1 on the pre-existing `inventory-browse.test.tsx` stale-range test (`/^1–12 of/`, 10.95 s); `npm run verify` exit 0 (49 s total, coverage 35.19 s; build/security OK, 0 vulnerabilities). Files changed: `src/testing/setup.ts`, `ProductsDirectory.test.tsx`, this spec. |

| frontend-senior (T8 verification) | Major (observed) | Full-suite load failed `ProductsDirectory.test.tsx` GET-count assertions (expected `getsBefore` = 2, received 5; also `requestsBeforeRender` expected 2, received 4) and `inventory-browse.test.tsx:288` timed out waiting for `/^1–12 of/` (3000 ms) when coverage ran at default parallelism. Temporary request-record diagnostics on **2026-12-18** showed the extra records were prior-test GETs (`/products/categories`, `/products?limit=12&skip=0`, `/products/search?q=phone&limit=12&skip=0`), confirming leaked in-flight requests, not duplicate list requests in the asserting tests. Root cause of the leak: RTK Query fetches started in earlier tests were still pending when `afterEach` reset the request log; MSW 3's `server.events` did not forward `request:start`/`request:end` to the test setup, so the first drain attempt waited on nothing. | Fixed in T8: `src/testing/setup.ts` wraps the MSW-intercepted `globalThis.fetch` to count in-flight requests, and `afterEach` yields two idle event-loop turns and waits for active requests (1 s guard) before `server.resetHandlers()` + `resetRequestLog()`; `beforeEach` also resets the request log. `inventory-browse.test.tsx` lines 288/302 `findByText` timeouts raised to 10000 ms and that test's per-test timeout raised to 15000 ms; no assertion or expected count was loosened. Verification: `npx vitest run ProductsDirectory.test.tsx` 16/16 passed; `npm run test` 17–18 s (≤ 30 s) with 86 files / 502 tests; three consecutive full `npm run verify` runs exited 0 (durations 53 s / 65 s / 67 s; coverage runs 40.93 s / 51.63 s / 54.81 s, all ≤ 90 s), totals statements 98.16% (642/654), branches 96.35% (450/467), functions 98.83% (169/171), lines 99.44% (536/539), `found 0 vulnerabilities`, security headers OK. Files changed in T8: `src/testing/setup.ts`, `src/app/products/(directory)/inventory-browse.test.tsx`, this spec; no app runtime code touched. |

No unresolved reviewer findings for the reported `ProductsDirectory.test.tsx` / `setup.ts`
hook-timeout failure: the bounded settle and `try/finally` reset close the cascade, and the T8
follow-up records the evidence. The `ProductsDirectory.test.tsx` GET-count flake remains fixed by
the `setup.ts` request isolation. One pre-existing open flake remains: the T8 follow-up recorded
`inventory-browse.test.tsx` failing its `/^1–12 of/` stale-range assertion in 1 of 5 post-fix
coverage runs; the speculative settled-range and wizard-timeout edits were reverted at owner
direction and no further change was made without the owner's decision.
