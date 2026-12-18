---
title: Add the /products/new product wizard with draft persistence and session-local create
project: stockroom
phase: 2 of 3
target: frontend
status: approved
spec_version: 1
owner: areydra
reviewed_by: [frontend-senior]
date: 2026-12-17
repo: /Users/areydra/Projects/Stockroom/Stockroom
---

# Add the /products/new product wizard with draft persistence and session-local create

## 1. Context and goal

Phase 1 ships the `/products` directory with URL/Redux/API-cache synchronized browsing, editing and
deleting of the 194 DummyJSON products. Operators still have no way to onboard a product: the Topbar
"New product" action was withheld, `/products/new` does not exist, and the Edit product dialog has no
create counterpart. Phase 2 adds a full-page four-step wizard at `/products/new` using React Hook Form,
Yup and Redux Toolkit; autosaves a resumable draft to Redux and `localStorage`; contains three data
steps plus a Review step; and makes the created product appear in the session directory so it can be
opened in Edit with every created property pre-filled. DummyJSON's `POST /products/add` is echo-only:
it always returns id `195`, returns only eight fields, and `GET`/`PUT`/`DELETE /products/195` return
404, so created products are session-local by design. Phase 2 also extracts the existing Edit wizard
into shared components so Edit and Create run one form, one schema and one stepper, as the Feature 2
design (`Stockroom.figcraft` frames `Product Wizard — Feature 2`, `Dialog/Resume`, design notes
D-9, D-12, D-14 and D-16) requires.

## 2. Scope

### In scope

- `/products/new` route with a four-step numbered wizard: Step 1 Basic info, Step 2 Pricing & stock,
  Step 3 Shipping, Step 4 Review. The first three are data steps; Step 4 is the review and submit step.
- Shared create/edit wizard per owner decision **2A**: extract the form shell, stepper, schema,
  defaults, step fields and review cards from Phase 1 into shared modules; `/products/new` uses them
  and the existing `EditProductDialog` is switched to the same shared wizard in edit mode.
- Owner decision **3A**: SKU rule `^SKU-[A-Z]{3}-[0-9]{4}$` (example `SKU-RED-1001`; `SKU-GR-1003`
  is invalid) applies to create and edit. `SKU_PATTERN`, Edit validation, hints and tests are updated.
- All Step 1–3 fields and rules from the Feature 2 requirement, including `useFieldArray` variations
  with case-insensitive duplicate SKU rejection and `yup.when` conditional fragile handling.
- Step 4 review cards with Edit ghost buttons preserving every value and current step; actions
  `Back` and `Save product` (create) or `Save changes` (edit). The shared wizard keeps the existing
  Edit wording for the three review card headings (`1 - Basic information`,
  `2 - Pricing & variations`, `3 - Shipping & supplier`) per owner decision **14**: Create and Edit
  must align; “supplier” is wording only and no supplier input fields exist.
- Draft persistence per owner decisions **4A, 5A, 6A**:
  - Redux `draft` slice plus one `localStorage` key `stockroom.product-draft.v1`, schema version 1.
  - Autosave on every field change and step change, synchronously into Redux and `localStorage`,
    after the first change from blank defaults. One draft per browser profile, no expiry, no user
    scoping; valid partial/invalid values are saved; corrupt or old-version data is ignored silently.
  - Returning to `/products/new` with a saved draft opens the blocking `Dialog/Resume` prompt:
    title `Resume saved product draft?`; body `You have an unfinished draft for <draft title>.
    Continue where you left off?` with `Untitled product` fallback when the saved title is blank;
    Quiet `Discard` and Primary `Resume` buttons; no X; Escape and backdrop clicks do nothing;
    initial focus on `Resume`; focus trapped. Resume restores all values and the saved step; Discard
    clears Redux and localStorage and resets to blank Step 1.
  - No Cancel/X on the wizard pages; the operator leaves by browser Back, refresh or tab close and
    the draft remains. Successful create clears the draft; failing create keeps it.
- Topbar `New product` action per owner decision **10A** and design D-9: `Button Primary+Plus`
  compact `132×36` linking to `/products/new` at 1920, 1280, 768 and 390; header heights
  128/72/60 at desktop/tablet/phone. It is the only page-level action in the directory shell.
- Optimistic session-local create per owner decisions **8B, 9C, 12A, 13A**:
  - `/products/new` primes the default directory page `getProducts({ limit: 12, skip: 0 })` while
    the wizard is mounted. On Save the optimistic row lands in that cached page, then the route
    navigates to `/products?page=1`; the new row shows `Saving…` and its Edit/Delete controls are
    disabled while the POST runs. Direct opens of `/products/new` work the same way.
  - Synthesized `Product` carries every entered form property, a unique negative session id,
    DummyJSON-style product-level SKU `CAT-BRD-TITLE-NNN` (category, brand and title 3-letter codes
    plus 3-digit session sequence; e.g. `LAP-SMO-BRO-001`), rating `0`, empty thumbnail, availability
    mapped from stock, `isSessionLocal: true`, variations, and conditional handling fields.
    `POST /products/add` returns 201; its fixed id `195` and partial body are ignored for identity.
  - Create has the Phase 1 20% simulated failure draw before the network call, plus real HTTP/network
    failures. On failure the optimistic row is removed from the cache and the range/total reverts;
    the error Toast is `Couldn't create product` / `Your draft is still saved in this tab. Try again.` with
    `Retry`. Retry re-inserts the same local product and repeats the POST with a fresh draw. Success
    leaves the row, shows `Product created` / `<title> added to the directory.` for 4 seconds, and
    clears the draft from Redux and localStorage. Reload returns the 194 DummyJSON originals.
  - Created products stay editable and deletable from the directory for the session. Opening Edit
    pre-fills every value entered at create. For `isSessionLocal: true` products, Edit and Delete
    are handled in the Redux cache without PUT/DELETE requests, with the Phase 1 optimistic patch,
    20% simulated failure, rollback, Retry and toast copy. API products keep the Phase 1 network path.
  - Search, category and sort views overlay matching session-created products while the memory-only
    `sessionLocalCreated` flag is true: filtered/sorted plans request the full server result
    (`limit: 0`, client slicing) and merge session rows from the cached default page; title-substring
    search, category membership, shared sort comparator, combined totals/range/pagination. The default
    unfiltered first page keeps its cached paged path; default page 2+ keeps the retained-row
    limitation. Reload clears session state; §4.6 has the flow.
- Existing Phase 1 behavior remains intact except the documented amendments below: shared wizard
  extraction, 3-letter SKU rule, Topbar action, new `draft` store slice, new `Product.isSessionLocal`
  field, and the draft localStorage exception. `/products` filtering, three-way sync (C3C), Edit and
  Delete flows, cache semantics and security headers stay as approved in Phase 1.

### Out of scope

- Backend, database, authentication or user-scoped drafts. DummyJSON cannot persist created products;
  server-side create persistence is not possible in this phase and is not faked with route handlers.
- Draft persistence for the Edit product dialog. Drafts belong only to `/products/new`; Edit keeps
  the Phase 1 immediate-close, no-draft behavior.
- Supplier input fields of any kind. “Supplier” remains wording in the existing shared Review card
  heading only (owner decision 14).
- A separate “Discard draft” control on the wizard page or a Cancel/X button on `/products/new`.
  Discard exists only inside the Resume dialog.
- Server-side network PUT/DELETE for session-created products (they are local-only).
- Edits to a created product across reloads, multiple drafts, draft version history, draft expiry,
  cross-tab live draft synchronization or draft prompt on any route other than `/products/new`.
- Roadmap file, Feature 3, product detail route, bulk actions, stock history, image upload,
  reviews display, real supplier integration, or any change to the Phase 1 filter/sort/page matrix.
- New runtime dependencies. React Hook Form, Yup, Redux Toolkit, RTK Query and Next.js already cover
  every requirement; draft JSON parsing uses existing Yup and native `localStorage`.

### Feature 2 requirement coverage

| Requirement bullet | Where satisfied |
|---|---|
| Step 1 title 3–100, brand required, category from API, description min 20 | §4.2, §8.4, §8.6, §10 AC4–AC5 |
| Step 2 price > 0, stock integer ≥ 0, discount 0–99 | §4.2, §8.6, §10 AC6 |
| Dynamic variations with add/remove, Color/Size/SKU/Extra price | §4.2, §8.4, §8.6, §10 AC6–AC7 |
| SKU format `SKU-[A-Z]{3}-[0-9]{4}` and duplicate rejection | §2 (3A), §8.2, §8.6, §10 AC6 |
| Step 3 weight/dimensions > 0 and conditional fragile/hazardous/notes | §4.2, §8.6, §10 AC8 |
| Step 4 review with Edit buttons and no data loss | §4.2, §4.5, §8.4, §8.6, §10 AC9–AC10 |
| Draft auto-restore with `Resume saved product draft?` prompt | §4.1, §4.3, §8.3, §8.5, §10 AC11–AC13 |
| Step 3 has no supplier inputs; Create/Edit aligned | §2 (14), §8.4, §8.6, §10 AC10 |
| Created product shows in list and Edit opens pre-filled | §4.4–4.5, §5.3, §6, §8.2, §10 AC14, AC18–AC20 |

### Amendments to the approved Phase 1 spec

These Phase 2 decisions supersede the named Phase 1 statements; all other Phase 1 decisions remain
canonical:

| Phase 1 statement superseded | Phase 2 rule |
|---|---|
| §2 out-of-scope list: `/products/new`, draft save/resume and Topbar `New product` button excluded | Now in scope for Phase 2 (owner 6A, 10A) |
| §6 / §9: nothing is written to `localStorage`; no persistence | One exception: `stockroom.product-draft.v1` only for the `/products/new` draft (owner 4A); no cookies/sessionStorage/IndexedDB |
| §8.2: no endpoint or hook for `/products/add` or any create flow | `createProduct` mutation calls `POST /products/add` for create only (owner 9C) |
| §8.2 / §8.6 / §10 AC18: SKU pattern `^SKU-[A-Z]{2,4}-[0-9]{4}$` | `^SKU-[A-Z]{3}-[0-9]{4}$` for Create and Edit (owner 3A) |
| §8.1: Edit wizard files live only under `src/app/products/(directory)/_components` | Promoted shared wizard and primitives per owner 2A; behavior/copy for Edit preserved |
| §8.2 `Product` model and optimistic update helper have no session marker | Optional `isSessionLocal?: boolean`; preserved across edits; true only for session-created products |
| §3 denied/absent list: “No user can create products, create variants on a create route, access `/products/new`” | Phase 2 operator may open `/products/new`, create session products and their variants, and edit/delete session-created products (owner 1A–13A); no auth still exists |
| §10 AC14/AC29/AC30: “Nothing is written to storage”, store shape excludes `draft`, Topbar has no New product button | Phase 2 adds the draft slice/localStorage key, new Topbar action, and allows storage writes for the draft only; AC14 gains the draft exception, AC29 store now includes `draft`, AC30 Topbar now includes the action (owner 4A, 10A) |
| §8.4 Topbar no brand/subtitle on tablet/phone and topbar test expectations | Repo implementation already renders brand+subtitle at every breakpoint; Phase 2 adopts that implementation and adds the button, updates Phase 1 test expectations (owner 10A/D-9; see §8.4) |
| §8.4 Topbar has no `New product` button | Topbar carries the compact New product action per design D-9 (owner 10A) |
| §8.5 copy / Topbar rule (Edit-only copy, no wizard/resume/priming copy) and mobile drawer-only filter rule | Phase 2 adds create wizard/Resume/priming/session copy and the Topbar New product link; all other Phase 1 copy/rules stay canonical |
| §5.3 / §8.2 request model: one categories request per session, one list request per URL change | `/products/new` additionally primes `getProducts({ limit: 12, skip: 0 })` on mount (owner 13A); no extra directory requests are added |
| §8.1 / §4.6 Edit dialog contract: Edit is the only read surface beyond directory queries | Owner 20A adds the read-only Product preview dialog opened from the new eye action; 21A adds RTK Query detail caching: fulfilled `getProduct` cache opens immediately with no GET/skeleton, cache miss fetches with skeleton, edit patches existing detail cache only, and Edit stays cache-prefilled with zero GET; preview has no stepper/edit actions and failure uses the existing error Toast + Retry |

## 3. Users, roles and permissions

Phase 2 has one actor, **Operator**, with no authentication, accounts, roles or tenant boundary
(Phase 1 §3 unchanged).

- The operator may open `/products` and `/products/new`, use the Topbar `New product` link, complete
  any step, navigate Back/Edit/Continue/Review, save, resume a draft, discard a draft, and edit or
  delete a session-created product in the directory.
- The operator may create a product only through the validated Step 4 flow; no hidden or partial
  save path exists. Validation failures send no POST.
- Denied / absent: no unauthenticated distinction (no auth exists), no cross-user visibility rule
  beyond the local browser, no bulk create, no server-persisted product creation, no draft sharing
  between users, no API write for session-local products, no direct read of another user's draft
  (drafts are same-origin browser state and are visible to anyone using that browser profile —
  documented in §9). Hidden controls are UX only; the only security-relevant protections are the
  existing CSP/headers and the rule that draft content is never logged or sent anywhere except the
  explicit `POST /products/add` payload and `localStorage`.

## 4. Flows

Every flow below is written as numbered steps with its failure branch and a sequence diagram.
Participants: Operator, Browser UI, Redux store (wizard/draft slices and RTK Query cache), Next
router, `localStorage`, DummyJSON API, Toast viewport. Percentages are literal; the 20% simulated
failure draw applies to create, and to edit/delete of session-local products. Phase 1 flows for
`/products` browsing, filters, API-product edit and API-product delete are unchanged except where
amended in §2 and §4.5.

### 4.1 Opening `/products/new`, draft hydration and Resume

1. The operator clicks `New product` in the Phase 1 Topbar (or opens `/products/new` directly). The
   server renders the route with metadata title `New product`; the client page renders the wizard
   header immediately: Stockroom brand (mark 32×32 + wordmark), H1 `New product`, and at ≥768px the
   subtitle `Draft saves automatically. Leave and come back any time.`; the page shell is capped at
   1024px centred. The page is dynamic (`force-dynamic` root layout, Phase 1 §8.1).
2. Before reading browser storage the route renders the `NewProductPageSkeleton` (header already
   visible; stepper-shaped and surface-card skeletons with `aria-busy` and one `sr-only` status).
   In a mount effect `use-product-draft` reads `localStorage.getItem("stockroom.product-draft.v1")`,
   parses and structurally validates it with `productDraftStorageSchema`.
   - No key, invalid JSON, wrong `schemaVersion`, or structural validation failure: remove the key
     if present, dispatch `hydrateDraft(null)`, set hydrated, render a blank wizard at Step 1 with
     `EMPTY_PRODUCT_FORM_VALUES` (all fields blank, `variations: []`,
     `requiresSpecialHandling: false`, `hazardousMaterialDisclaimer: false`, `specialShippingNotes:
     ""`). No prompt is shown.
   - Valid stored draft: dispatch `hydrateDraft(storedDraft)`, set hydrated, render the form with
     `storedDraft.values` and `storedDraft.currentStep` behind a 40% ink scrim, and open
     `ResumeDraftDialog` immediately.
3. `ResumeDraftDialog` is a native `<dialog>` 342×188, radius 24, white surface, shadow lg, centred
   on all breakpoints at `min(342px, 100vw−32px)`. It has no close X. Title
   `Resume saved product draft?`; body `You have an unfinished draft for <draft title>. Continue
   where you left off?` where `<draft title>` is the trimmed saved `title` or `Untitled product`
   when blank. Footer grid has two equal 143px buttons: Quiet `Discard` (left) and Primary `Resume`
   (right). Focus is trapped; initial focus is `Resume`. Escape and backdrop clicks do nothing.
4. **Positive branch — Resume.** Primary `Resume` closes the dialog, keeps Redux draft values and
   current step, and moves focus to the first control of the restored step (for Step 4 this is its
   first Edit button in the review card). The wizard header and stepper show the restored step; no
   data is lost and no new request runs.
5. **Negative branch — Discard.** Quiet `Discard` dispatches `discardDraft()`, clears
   `localStorage` key `stockroom.product-draft.v1`, resets the form to
   `EMPTY_PRODUCT_FORM_VALUES` at Step 1, closes the dialog and focuses `Product title`. No POST
   runs. A subsequent visit has no draft and no prompt.
6. While `/products/new` is mounted (hydrated or not) the route runs the lazy priming query
   `getProducts({ limit: 12, skip: 0 })` as the directory-page priming query (decision 13A). It calls
   `useLazyGetProductsQuery()` and triggers `{ limit: 12, skip: 0 }` once on mount with the
   `preferCacheValue` flag set to `true` (`trigger(args, true)`), so a fresh cached page resolves
   without a request and only a missing/stale entry issues a GET; it subscribes to the returned query
   state and attaches a no-op catch to the trigger promise so a rejected priming does not become an
   unhandled rejection. Retry re-calls `trigger(args, true)`. `Continue`, `Back`,
   `Review` and Review `Edit` remain fully interactive regardless of priming state. Step 4's
   `Save product` is enabled only when priming has settled with success; while priming is fetching
   Save is disabled with its normal `Save product` label (no `Saving…`), and if priming has failed
   the Step 4 action area shows inline `Couldn't load the directory. Try again.` with a Secondary
   `Retry` button that re-triggers the priming query while Save stays disabled. No POST,
   `queueCreate`, navigation or draft clear occurs until priming succeeds. Priming failure never
   blocks filling or navigating Steps 1–4. The retry/error is only about the directory page used
   for the optimistic insert, not a wizard validation error.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant Page as New product page · Next.js client component
  participant Draft as Draft store · Redux Toolkit slice
  participant Browser as Saved draft · localStorage v1
  participant Cache as Product cache · RTK Query
  participant API as DummyJSON REST API

  Ops->>Page: Open /products/new from Topbar link or direct URL
  Page-->>Ops: Show New product header and NewProductPageSkeleton while draft is read
  Page->>Browser: Read localStorage key stockroom.product-draft.v1
  Page->>Page: Validate draft with productDraftStorageSchema (Yup)
  Page->>Cache: Subscribe getProducts limit=12 skip=0
  alt Cache empty or stale
    Cache->>API: GET /products?limit=12&skip=0
    API-->>Cache: 12 products and total 194
  else Cache fresh
    Cache-->>Page: Return cached default page
  end
  alt No draft, invalid JSON, wrong schemaVersion or schema failure
    Page->>Browser: Remove draft key if present
    Page->>Draft: hydrateDraft(null) on draft slice
    Page-->>Ops: Show blank Step 1 with empty variations
  else Valid saved draft found
    Page->>Draft: hydrateDraft(storedDraft) on draft slice
    Page-->>Ops: Prefill form behind scrim and open ResumeDraftDialog
    alt Operator clicks Resume
      Page-->>Ops: Close dialog and focus first field on restored step
    else Operator clicks Discard
      Page->>Draft: discardDraft() on draft slice
      Page->>Browser: Remove saved draft key
      Page-->>Ops: Close dialog and focus Product title on blank Step 1
    else Operator presses Escape or clicks backdrop
      Page-->>Ops: Keep dialog open because no close control exists
    end
  end
```

### 4.2 Wizard steps, validation, navigation and Review

1. The shared wizard renders the header outside the card, then `ProductWizardStepper` (horizontal
   720×28 at ≥768 with labelled numbered circles `Basic info`, `Pricing & stock`, `Shipping`,
   `Review`; compact `Step N of 4` + current label + 30px progress track at <768), then one white
   surface card holding the current step's fields, then actions outside the card. Content is capped
   at 1024px (inner 976; tablet inner 672; phone inner 358). At ≥768 actions are right-aligned; at
   <768 actions stack full width. Each field is 86px including its hint/error line so a validation
   message never reflows the card; at most one hint or error line replaces the other.
2. **Step 1 Basic info.** Fields: Product title (text, hint `3–100 characters`), Brand (text), Category
   (required searchable dropdown populated by `GET /products/categories` as in Phase 1; no
   `All categories` row in this form), Description (textarea, hint `Minimum 20 characters`). Actions:
   only Primary `Continue` (no Back or Cancel on Step 1). `Continue` validates only Step 1; invalid
   fields show inline Yup messages with `aria-invalid`/`aria-describedby` and focus moves to the
   first invalid control in order title → brand → category → description; the step does not advance.
   Valid Continue moves to Step 2. Typing updates local RHF state and triggers autosave (§4.3).
3. **Step 2 Pricing & stock.** Fields: Base price (numeric with `inputMode="decimal"`, `$` prefix,
   hint `Required, greater than 0`), Stock quantity (`inputMode="numeric"`, hint
   `Whole number, 0 or more`), Discount (%) (optional, hint `Optional, 0–99`). Below, the Variations
   field group heading `Variations` with hint `One row per variation. SKU format: SKU-XXX-0000,
   duplicate codes are rejected.`, column heads `COLOR`, `SIZE`, `SKU CODE`, `EXTRA PRICE`. Rows are
   `useFieldArray` rows: Color 220px, Size 180px, SKU code 400px, Extra price 200px, remove icon
   button at the right edge; a secondary `+ Add variation` button appends a blank row at the end.
   Fresh defaults start with zero rows (owner 11A); the array may remain empty. Actions: Secondary
   `Back` (returns to Step 1 keeping all values, no validation) and Primary `Continue` (validates
   Step 2 fields and every variation row).
   - SKU: trimmed, required, must match `^SKU-[A-Z]{3}-[0-9]{4}$` (case-sensitive uppercase pattern;
     `SKU-RED-1001` valid, `SKU-GR-1003` invalid). Error message `Use SKU-XXX-0000` when empty or
     malformed. Duplicate check compares trimmed values case-insensitively across all rows; a
     duplicate error message `Duplicate SKU code` attaches to the later duplicate row's SKU field
     via a custom Yup test. Row pitch is 100px when an error shows so the message clears the next
     row's label. Remove deletes only that row; no reorder control exists.
   - Validation failure shows inline messages, keeps all rows/values, focuses the first invalid
     control in order price → stock → discount → variation rows (color, size, sku, extraPrice), and
     does not advance. Valid Continue moves to Step 3.
4. **Step 3 Shipping.** Fields: Weight (kg), Width (cm), Height (cm), Depth (cm) — each required
   numeric > 0, hint `Required, greater than 0`, Weight on its own 309px cell above a three-column
   Width/Height/Depth row; checkbox `Requires special fragile handling` with hint `Hazardous
   declaration and shipping notes become mandatory`. When unchecked, no conditional fields render
   and no conditional values are included in the request. When checked, a warm-50 panel renders
   uppercase caption `SPECIAL HANDLING · REQUIRED BECAUSE FRAGILE IS CHECKED`, checkbox `Hazardous
   material disclaimer` (hint `Required when special handling is on`; must be checked; error
   `Hazardous material disclaimer must be checked`), and textarea `Special shipping notes` (hint
   `Minimum 10 characters`; required trimmed min 10; errors `Shipping notes are required`,
   `Shipping notes must be at least 10 characters`). Unchecking fragile hides both fields, clears their errors, and preserves their stored values
   (`false`/`""` or previously entered text) in `ProductWizardFormValues` for draft/restore; both
   keys are omitted from the request mapping. Actions: `Back` (keeps values, no validation) and Primary `Review`
   (validates Step 3; invalid focuses first invalid field, does not advance).
   The stepper label is `Shipping`; no supplier inputs exist (owner 7A/14).
5. **Step 4 Review.** Three summary cards use the existing shared Edit review wording per owner 14:
   `1 - Basic information` (Title, Brand, Category display name, Description),
   `2 - Pricing & variations` (Price, Stock, Discount; variations sunken list with column header
   `Variation · SKU code · Extra price` or `No variations`), `3 - Shipping & supplier` (Weight,
   Width, Height, Depth, Fragile handling, and when fragile is on: Hazardous material disclaimer and
   Special shipping notes). Every card has a Ghost `Edit` button that jumps to its step (1, 2 or 3)
   without validation and without losing values. Actions: Secondary `Back` (to Step 3) and Primary
   `Save product` (create) / `Save changes` (edit). On `Save product`, the whole schema is validated:
   if any step is invalid, the wizard jumps to the first invalid step, shows its errors and focuses
   the first invalid field; no request and no draft clear occur. On valid, the submit flow in §4.4
   starts. At <768 each Review card is 358px wide, label above value; variations stack as full-width
   rows.
6. **Step-level invalid branches.** Any validation failure emits no API request, writes no create
   queue entry and keeps current step/values. `Back` never validates. `Edit` from Review never
   validates. Changing a conditional fragile value never auto-submits.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant Form as Shared ProductWizardForm · React Hook Form + Yup
  participant Draft as Draft store · Redux Toolkit slice
  participant Browser as Saved draft · localStorage v1
  participant Submit as Save product flow · section 4.4

  Ops->>Form: Fill Step 1 and click Continue
  Form->>Form: Validate title, brand, category and description with Yup step schema
  alt Step 1 is invalid
    Form-->>Ops: Show inline Yup errors, focus first invalid field and stay on Step 1
  else Step 1 is valid
    Form->>Draft: Save draft via saveDraft(values, currentStep 2)
    Draft->>Browser: Write key stockroom.product-draft.v1
    Form-->>Ops: Show Step 2 Pricing and stock
  end
  Ops->>Form: Add or remove variations with useFieldArray and fill price, stock, discount
  Ops->>Form: Click Continue
  Form->>Form: Validate Step 2 with Yup including SKU_PATTERN and duplicate SKU custom test
  alt Step 2 is invalid
    Form-->>Ops: Show messages such as Use SKU-XXX-0000 or Duplicate SKU code, focus first invalid field
  else Step 2 is valid
    Form->>Draft: Save draft via saveDraft(values, currentStep 3)
    Draft->>Browser: Write key stockroom.product-draft.v1
    Form-->>Ops: Show Step 3 Shipping
  end
  Ops->>Form: Turn on Requires special fragile handling
  Form-->>Ops: Show Hazardous material disclaimer and Special shipping notes with yup.when rules
  Ops->>Form: Fill Step 3 and click Review
  Form->>Form: Validate weight, width, height, depth and conditional fragile fields with Yup
  alt Step 3 is invalid
    Form-->>Ops: Show inline Yup errors, focus first invalid field and stay on Step 3
  else Step 3 is valid
    Form->>Draft: Save draft via saveDraft(values, currentStep 4)
    Draft->>Browser: Write key stockroom.product-draft.v1
    Form-->>Ops: Show Step 4 Review with three cards, Edit buttons and Save product
  end
  Ops->>Form: Click an Edit button on a Review card
  Form->>Draft: Save draft via saveDraft(values, targetStep)
  Form-->>Ops: Jump to that step and keep every value
  Ops->>Form: Click Back on Review
  Form->>Draft: Save draft via saveDraft(values, currentStep 3)
  Form-->>Ops: Show Step 3 and keep every value
  Ops->>Form: Click Save product
  Form->>Form: Validate whole form with productWizardSchema (Yup)
  alt Any step is invalid
    Form-->>Ops: Jump to first invalid step, focus first invalid field and send no request
  else Every step is valid
    Form->>Submit: Continue to Save product flow in section 4.4
  end
```

### 4.3 Draft autosave lifecycle

1. The draft slice is hydrated before the form mounts. Once hydrated and the Resume dialog is
   resolved (or absent), an RHF subscription watches all field values and currentStep changes.
   There is no debounce: each value change and each step navigation calls `saveDraft` with
   `{ schemaVersion: 1, values, currentStep, savedAt }` and synchronously writes the same JSON to
   `localStorage` under `stockroom.product-draft.v1`. `savedAt` is an ISO timestamp from the client
   clock, used only as metadata; no expiry logic reads it.
2. A change that returns the form exactly to `EMPTY_PRODUCT_FORM_VALUES` at Step 1 with no
   variations and fragile unchecked clears the draft instead of saving it (no prompt next visit).
3. While the Resume dialog is open, autosave is paused; the stored draft is not overwritten until
   Resume or Discard. If the form changes after Resume, autosave resumes. Discard clears both Redux
   and localStorage; successful create calls `completeCreate` and clears the localStorage key;
   a failed create leaves the draft untouched (values/currentStep 4) for later resume.
4. `localStorage` read/write/remove failures (private mode, quota) are caught; the form and Redux
   draft still work for the visit, no modal error interrupts the wizard, and no unhandled exception
   escapes. A full or unavailable storage means refresh restore is unavailable for that browser; no
   alternate storage (`sessionStorage`, IndexedDB, cookies) is attempted.
5. Parallel tabs are not live-synchronized; each tab writes the same key and the last write wins.
   A tab that was already mounted keeps its in-memory Redux draft until its own next change; a new
   `/products/new` mount reads what is currently in storage.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant Form as Shared ProductWizardForm · React Hook Form watch
  participant Draft as Draft store · Redux Toolkit draft slice
  participant Browser as Saved draft · localStorage v1
  participant Page as New product page · Next.js client component

  Ops->>Form: Edit any field or change step
  Form->>Form: RHF watch subscription reports the change
  alt Values match blank defaults on Step 1
    Form->>Draft: Clear draft via discardDraft()
    Draft->>Browser: Remove localStorage key stockroom.product-draft.v1
  else Any value differs or step is 2 to 4
    Form->>Draft: Save draft via saveDraft({ schemaVersion: 1, values, currentStep, savedAt })
    Draft->>Browser: Write localStorage key stockroom.product-draft.v1
    opt Browser storage throws quota or private mode error
      Browser-->>Form: Catch error and keep form usable with in-memory draft
    end
  end
  Ops->>Page: Refresh or close tab mid-wizard
  Note over Form,Browser: Draft stays in localStorage v1 and Redux memory is lost on reload
  Ops->>Page: Return to /products/new
  Page->>Browser: Read draft via readProductDraft()
  Page->>Page: Validate with productDraftStorageSchema (Yup)
  Browser-->>Page: Valid draft found, ResumeDraftDialog restores values and step via methods.reset
```

### 4.4 Save product: optimistic session create, success, failure and Retry

1. On Step 4 a valid `Save product` click in the new-product page runs:
   - Build `CreateProductRequest` from `toCreateProductRequest(values)` (trimmed strings, numeric
     conversions, variations, dimensions, conditional fields only when fragile is on; optional
     `discount` blank becomes 0; optional `extraPrice` blank becomes 0).
   - Allocate the next session identity in `src/lib/session-product.ts`: local id `-1`, `-2`, ...;
     product-level sku from `buildProductSku` per §6.1 (`CAT-BRD-TITLE-NNN`, e.g. category
     `groceries`, blank brand, title `Water`, sequence 1 → `GRO-BRD-WAT-001`; DummyJSON example
     `GRO-BRD-WAT-042`); build the synthesized `Product` from the request plus `rating: 0`, empty
     `thumbnail`, `availabilityStatus` mapped from stock using the Phase 1 rule (0 → Out of Stock,
     1–12 → Low Stock, ≥13 → In Stock), copied variations and conditional fields, and
     `isSessionLocal: true`.
   - Ensure the draft is saved with `currentStep: 4` (`saveDraft` + localStorage write).
   - Save is available only after the priming query succeeded (§4.1 step 6). If priming is still
     fetching or failed this handler is not invoked: Save is disabled, and a priming failure shows
     the inline `Couldn't load the directory. Try again.` + `Retry` action in Step 4. The cached
     default page therefore exists before `queueCreate`; no POST or draft clear can happen without
     a cached page.
   - Dispatch `queueCreate({ product, request, queuedAt: Date.now() })` and `router.push("/products?page=1", {
     scroll: false })`. The page uses the same toast queue/visual contract as Phase 1
     (`ProductsToastViewport`).
2. ProductsDirectory mounts on `/products?page=1`, reads `pendingCreate` from the Redux `draft`
   slice, and in a layout effect (guarded by a `consumedLocalIdsRef` set keyed by the product id so
   React StrictMode double-invocation cannot re-apply) applies `patchProductCreate(store, product)`
   to the cached default page: if a cached `getProducts({ limit: 12, skip: 0 })` entry exists,
   prepend the product without dropping any cached row, increment `total` by 1 and keep
   `skip`/`limit`; the cached `products` array now holds server rows plus session rows while the
   renderer takes `products.slice(0, PAGE_SIZE)` for the visible page (a created product displaces
   the tail server row only while it exists; removing a session row later restores the full 12-row
   page from the retained array). If the product id is already present the patch is a no-op; if no
   matching cached entry exists no patch is applied (cannot happen after §4.1 priming success). The
   layout effect then dispatches `clearPendingCreate()` to consume the handoff, marks the product
   pending, and a mount effect starts the create attempt once per local id. The new row shows
   `Saving…` with a Neutral badge and its Edit/Delete controls disabled.
3. The create mutation wrapper draws the 20% simulated failure before the network call. A true draw
   rejects with `ApiError { kind: "simulated" }` and sends no HTTP request. Otherwise it calls
   `POST /products/add` with the request JSON; any non-2xx response or network error is an `http`
   or `network` failure. No automatic retry exists.
4. **Positive branch.** On HTTP 201 (or any 2xx) the optimistic row stays in the session cache;
   `Saving…` resolves to the availability badge derived from stock; pending clears; Edit/Delete
   become enabled; the draft clears in Redux and localStorage (`completeCreate` + `clearProductDraft`);
   `completeCreate` also sets `sessionLocalCreated: true` so §4.6 overlay is active; the success Toast
   (4 s, no action) shows `Product created` and `<title> added to the directory.` The directory
   retains the new product at page 1 for the session; no refetch or invalidation runs. Reload shows
   DummyJSON's original 194 products and no draft.
5. **Failure branch (simulated, HTTP or network).** `patch.undo()` removes the optimistic row and
   restores the cached default page's original products and total (range returns to `1–12 of 194`);
   pending clears; the draft slice and localStorage keep the Step 4 draft; the error Toast (8 s,
   role `alert`) shows `Couldn't create product` and `Your draft is still saved in this tab. Try again.` with a
   `Retry` action. Retry disables itself while pending, re-applies `patchProductCreate` for the same
   local product, marks pending and repeats `POST /products/add` with a fresh 20% draw; further
   failures repeat rollback and show the same Toast with Retry; success follows the positive branch
   and clears the draft. If the operator instead returns to `/products/new`, the prompt offers the
   retained draft. A failed first create leaves `sessionLocalCreated` false, so search/category/sort
   remain on the Phase 1 paged plan until a create succeeds.
6. **Multiple creates, identity and handoff expiry.** Each fresh successful create allocates the
   next negative local id and next 3-digit session sequence suffix in `CAT-BRD-TITLE-NNN` (e.g.
   `HOM-LUM-DES-001`, `HOM-LUM-DES-002`); `buildProductSku` derives the three letter codes from the
   validated category/brand/title. Ids/skus never reuse `195`, so two created products do not
   collide. A failed attempt consumes its sequence number. Retry reuses the queued `PendingCreate`
   product, request, local id and SKU; it never allocates a new identity. A single
   pending create handoff is allowed at a time: while `pendingCreate` exists or a create attempt is
   pending, `Save product` is disabled on `/products/new` and `queueCreate` is a no-op for a second
   payload. `PendingCreate` carries `queuedAt` (epoch ms); ProductsDirectory consumes it only when it
   is at most 5 seconds old and only on `/products`, otherwise it dispatches `clearPendingCreate()`
   and starts nothing. An interrupted navigation therefore cannot trigger a POST later. If the
   handoff expires (>5 s, e.g. slow route chunk) it is cleared silently: no POST, no row and no
   failure Toast are produced, while the draft remains and can be resumed on `/products/new`.
   Leaving the directory/unmounting loses the failure Toast Retry callback; the retained draft is
   still offered on returning to `/products/new`. Closing/reloading the tab mid-request loses the in-flight
   attempt; the saved draft remains and can be resumed (a new attempt allocates a fresh identity).

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant Wizard as New product page · Next.js client
  participant Draft as Draft store · Redux Toolkit draft slice
  participant Browser as Saved draft · localStorage v1
  participant Cache as Product cache · RTK Query in Redux
  participant Dir as ProductsDirectory · React client
  participant API as DummyJSON REST API
  participant Toast as Toast · local React queue

  Ops->>Wizard: Click Save product on Step 4 Review
  Wizard->>Wizard: Validate productWizardSchema (Yup) and build CreateProductRequest plus new Product with CAT-BRD-TITLE-NNN SKU
  alt Validation fails
    Wizard-->>Ops: Jump to first invalid step, focus first invalid field and keep the draft
  else Valid
    alt Directory load failed
      Wizard-->>Ops: Keep Save disabled and show Couldn't load the directory with Retry
    else Directory load succeeded
      Wizard->>Draft: Save Step 4 draft via saveDraft with currentStep 4
      Wizard->>Browser: Write localStorage key stockroom.product-draft.v1
      Wizard->>Draft: Queue create via queueCreate with product, request, queuedAt
      Wizard->>Dir: Navigate to /products?page=1 with router.push
    end
  end
  Dir->>Cache: patchProductCreate prepends product and raises total to 195
  Dir->>Draft: Clear handoff via clearPendingCreate()
  Dir-->>Ops: Show new row with Saving badge and disabled Edit and Delete buttons
  alt Simulated failure draw below 0.2
    Dir->>Cache: Roll back insert via patch.undo, remove row and restore total 194
    Dir-->>Ops: Show Couldn't create product toast with Retry and keep saved draft
    opt Operator clicks Retry
      Toast->>Dir: Disable Retry, re-apply patchProductCreate and repeat POST with fresh Math.random draw
    end
  else HTTP or network failure
    Dir->>API: POST /products/add with CreateProductRequest
    API--xDir: Return non-2xx response or network error
    Dir->>Cache: Roll back insert via patch.undo, remove row and restore total 194
    Dir-->>Ops: Show Couldn't create product toast with Retry and keep saved draft
  else Success
    Dir->>API: POST /products/add with CreateProductRequest
    API-->>Dir: Return 201 with echoed id 195 and partial fields
    Dir->>Draft: completeCreate() clears draft and pending and sets sessionLocalCreated
    Dir->>Browser: clearProductDraft() removes localStorage key
    Dir-->>Ops: Keep row, enable Edit and Delete, and show Product created toast
    Note over Dir,Draft: sessionLocalCreated enables toFullListPlan overlay in search, category and sort section 4.6
  end
```

### 4.5 Session-created product Edit and Delete (local-only)

1. After a successful create, the row/card's pencil and trash controls are enabled. Clicking pencil
   opens the existing `EditProductDialog` at ≥768 or sheet at <768 over the directory, header
   `Edit product`, subtitle `<product-level sku> - <category name> - step N of 4`; the shared
   `productToFormDefaults` fills every field from the synthesized product: title, brand, category,
   description, price, stock, discountPercentage, variations (color, size, sku, extraPrice),
   weight, width, height, depth, requiresSpecialHandling, and conditional
   hazardousMaterialDisclaimer/specialShippingNotes. Values are editable under the same schema and
   SKU `{3}` rule; Edit uses the shared wizard steps and review cards in edit mode (no draft, no
   autosave, unchanged Phase 1 Cancel/Escape behavior). The dialog remains mounted state until
   closed; Create has no draft prompt here.
2. `Save changes` validates all steps as in Phase 1 §4.6. On valid, the optimistic update is applied
   to every cached list entry containing the negative id via `patchProductUpdate` (preserving
   `isSessionLocal: true`, including after an edit that removes/changes variations); pending shows
   `Saving…`; edit/delete controls disabled while pending.
3. Because the product is `isSessionLocal: true`, no `PUT /products/{id}` request is sent. The
   mutation wrapper still draws the Phase 1 20% simulated failure anew for each attempt:
   - Success: keep optimistic values; pending clears; success Toast `Product updated` /
     `<title> - <price>` (4 s, no action); Edit reopened later is pre-filled with the updated
     values.
   - Failure: `patch.undo()` restores previous values/badge/order/total; pending clears; error Toast
     `Couldn't update product` / `Rolled back to the previous values.` with Retry; Retry repeats the
     local update with a fresh draw and never calls PUT. All other browser/network facts do not
     apply because no request occurs.
4. Clicking trash opens the same `Delete product?` confirm dialog (body `${title} will be removed
   from the directory. Past transactions keep their lines.`, Quiet Cancel / Danger Delete, initial
   focus Cancel). Confirm applies `patchProductDelete` optimistically (row removed, cached total
   decremented), pending disables actions, and because `isSessionLocal` is true no `DELETE` request
   is sent; the 20% simulated draw still runs:
   - Success: removal stays; success Toast `Product deleted` / `<title> removed from the
     directory.` (4 s); no refetch.
   - Failure: `patch.undo()` restores the row and range/total; error Toast `Couldn't delete
     product` / `Rolled back to the previous list.` with Retry; Retry repeats the local removal with
     a fresh draw and no DELETE.
5. API-origin products (`isSessionLocal` absent/false) keep Phase 1 behavior unchanged: normal
   PUT/DELETE HTTP requests, optimistic patches, simulated failures, rollbacks, Retry, toasts and
   cache rules. The only edits to those paths are the shared SKU `{3}` rule, shared wizard
   components/copy and preserved `isSessionLocal` field.
6. If the user deletes the last row on page 1 or changes category in local edit, the existing
   Phase 1 cache-patch and page-clamp rules apply to the cached entries that contain the local id.
   `patchProductCreate` retains all cached server rows in the default-page array (the renderer slices
   the first 12 for view), so deleting a session-created row exposes the next retained server row
   again and restores a full 12-row page; total decrements back to 194 and no server fetch repairs
   session-created rows (they remain session-local by design). While a session-created row is
   visible on the default page, the tail server row it displaces is hidden from the visible page
   only; no server row is deleted from the cache. If a local edit changes the category, the product
   remains in the default-page cache, and search/category/sort views include or exclude it according
   to §4.6. **Remaining accepted limitation (default unsorted page 2+):** page 2+ requests server
   `skip=(page-1)*12` without offset reindexing, so while the session row is displayed on page 1 the
   original server row 12 is hidden from visible pages and page 1 `total` reads 195 for server 194
   rows; default page 2+ does not contain session rows. Search, category and sort views are no
   longer limited: §4.6 overlays matching session rows on full server results. These limitations end
   on reload, which restores 194 rows and no session state. No offset/pagination redirect is
   attempted for default page 2+.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant Dir as ProductsDirectory · React client
  participant Dialog as EditProductDialog or ConfirmDeleteDialog · React
  participant Cache as Product cache · RTK Query in Redux
  participant Toast as Toast · local React queue

  Ops->>Dir: Click pencil or trash on a product created in this session (isSessionLocal)
  alt Edit pencil
    Dir->>Dialog: Open EditProductDialog prefilled via productToFormDefaults
    Ops->>Dialog: Click Save changes
    Dialog->>Dialog: Validate all steps with productWizardSchema and SKU_PATTERN
    alt Invalid
      Dialog-->>Ops: Jump to first invalid step, focus first invalid field and keep values unchanged
    else Valid
      Dialog->>Cache: patchProductUpdate applies edited values optimistically with undo snapshot
      Dialog-->>Ops: Close dialog, show Saving badge on row and disable its controls
      alt Simulated failure draw below 0.2
        Dialog->>Cache: Roll back via patch.undo and restore previous values
        Toast-->>Ops: Show Couldn't update product toast with Retry
        opt Operator clicks Retry
          Toast->>Dialog: Disable Retry and repeat local update via simulateSessionMutation with fresh draw and no PUT
        end
      else Success with no network call
        Dialog->>Cache: Keep optimistic values and isSessionLocal true
        Dialog->>Cache: Refresh filtered overlay from updated cached default page with no GET or PUT
        Toast-->>Ops: Show Product updated toast for 4 seconds
      end
    end
  else Delete trash
    Dir->>Dialog: Open ConfirmDeleteDialog
    Ops->>Dialog: Click Delete
    Dialog->>Cache: patchProductDelete removes cached row with undo snapshot
    Dialog-->>Ops: Remove row from visible list
    alt Simulated failure draw below 0.2
      Dialog->>Cache: Roll back via patch.undo and restore row and totals
      Toast-->>Ops: Show Couldn't delete product toast with Retry
      opt Operator clicks Retry
        Toast->>Dialog: Disable Retry and repeat local delete via simulateSessionMutation with fresh draw and no DELETE
      end
    else Success with no network call
      Dialog->>Cache: Remove row from search, category and sort overlay and keep sessionLocalCreated true
      Toast-->>Ops: Show Product deleted toast for 4 seconds
    end
  end
```

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant Dir as ProductsDirectory · React client
  participant Dialog as EditProductDialog · React Hook Form + Yup
  participant Cache as Product cache · RTK Query in Redux
  participant API as DummyJSON REST API
  participant Toast as Toast · local React queue

  Ops->>Dir: Click Edit on a product from the server
  Dir->>Dialog: Open shared ProductWizardForm in edit mode with cached values
  Ops->>Dialog: Click Save changes
  Dialog->>Dialog: Validate all steps with productWizardSchema
  Dialog->>Cache: patchProductUpdate applies edited values optimistically with undo snapshot
  alt Simulated failure draw below 0.2 or HTTP or network error
    API--xDialog: Return error if PUT /products/{id} was sent
    Dialog->>Cache: Roll back via patch.undo and restore previous values
    Toast-->>Ops: Show Couldn't update product toast with Retry
  else Success
    Dialog->>API: PUT /products/{id} with UpdateProductRequest
    API-->>Dialog: Return 200 with echoed product
    Dialog->>Cache: Keep optimistic values and resolve Saving badge
    Toast-->>Ops: Show Product updated toast for 4 seconds
  end
  Note over Dir,Cache: Existing server products keep the normal edit flow with shared ProductWizardForm and SKU_PATTERN variation rule
```

### 4.6 Session overlay in search, category and sort views

1. `completeCreate()` sets memory-only `sessionLocalCreated: true` in the draft slice. It stays true
   through local edits/deletes, discard, and pending handoffs; a reload resets it with the rest of
   the store. While true and the active filters include search, category or sort:
   - `useProductsResultsModel` reads session rows from the cached default first page
     (`productsApi.endpoints.getProducts.select({ limit: 12, skip: 0 })` data filtered by
     `isSessionLocal: true`).
   - `toFullListPlan(plan)` expands a Phase 1 server-paged plan to `limit: 0` with `mode: "client"`
     (dropping `skip`, keeping `sortBy`/`order`); existing client-mode plans are unchanged. The
     effective query fetches the complete matching server set with no `skip`.
   - Session rows filter by trimmed case-insensitive `title` substring (mirroring DummyJSON
     `/products/search`, which matches title only), then merge session-first with dedupe by id over
     server rows. Existing `applyClientStage` applies the active category filter, the shared sort
     comparator (price/title, asc/desc, id tiebreak) and the page slice. `derivedTotal`,
     `visibleProducts`, range labels, pagination and `onMeta` all use the combined result.
2. Default unfiltered first page (`hasFilterOrSort === false`) keeps the cached paged
   `patchProductCreate` path untouched: no extra GET after create, no overlay double count, and the
   visible page remains `slice(0, PAGE_SIZE)`. Default page 2+ keeps the retained-row limitation in
   §4.5 step 6.
3. Local edit/delete of a session row while in a filtered/sorted view updates or removes it through
   the existing default-page `patchProductUpdate`/`patchProductDelete`; the overlay recomputes with
   zero GET/PUT/DELETE. Deleting the last session row keeps `sessionLocalCreated` true and the
   full-list plan active so query keys do not flip back and refetch.
4. Search is title-only substring after trim and lowercase; category is exact slug membership; sort
   uses the same comparator as client mode; totals include matching session rows while the query
   result is combined.
5. Reload clears memory/cache: `sessionLocalCreated` starts false, Phase 1 paged plans and requests
   return, and `/products` shows 194 API rows with no session overlay.

```mermaid
sequenceDiagram
  autonumber
  actor Ops as Operator
  participant Dir as ProductsDirectory · React client
  participant Results as useProductsResultsModel hook
  participant Cache as Product cache · RTK Query in Redux
  participant API as DummyJSON REST API

  Ops->>Dir: Change search, category, sort or page
  Dir->>Results: Build plan with buildQueryPlan(filters)
  Results->>Cache: Read selectSessionLocalCreated and cached default page getProducts limit=12 skip=0
  alt sessionLocalCreated false
    Results->>Cache: Use paged query plan limit 12 skip page-1 times 12
    Cache->>API: GET list endpoint with limit=12 and skip
    API-->>Cache: Server page and total
  else sessionLocalCreated true and search, category or sort active
    Results->>Results: toFullListPlan(plan) sets limit=0 and mode client
    Results->>Cache: Query full list from searchProducts or getProductsByCategory or getProducts with sortBy and order
    Cache->>API: GET matching endpoint with limit=0 and no skip
    API-->>Cache: All matching server products and total
    Results->>Results: Filter cached session rows by title substring with matchesSessionSearch then merge session-first dedupe id
    Results->>Results: applyClientStage filters category, sorts and slices the page
    Results-->>Dir: Show visibleProducts, total, range and pagination including session rows
  end
  opt Local edit or delete on a session row while filtered or sorted
    Dir->>Cache: patchProductUpdate or patchProductDelete on cached default page
    Results-->>Dir: Recompute overlay from updated cache with no GET or PUT or DELETE
  end
  Note over Results,Cache: Deleting last session row keeps selectSessionLocalCreated true and avoids refetch
```

## 5. External API and query contract

### 5.1 Unchanged Phase 1 contract

`/products` keeps every endpoint, query argument, cache key and error rule in Phase 1 §5:
`GET /products`, `GET /products/search`, `GET /products/category/{slug}`,
`GET /products/categories`, `GET /products/{id}` (read-only preview for server-origin rows),
`PUT /products/{id}`, `DELETE /products/{id}`, base URL
`https://dummyjson.com`, and `keepUnusedDataFor: 86400` with no tag invalidation. No changes are
made to the directory's fetch plan, three-way sync, pagination, optimistic update/delete for API
products or its error copy. The only additions are the `createProduct` mutation, the priming read
on `/products/new`, and local branches for `isSessionLocal` products below.

### 5.2 `POST /products/add` — create product

- **Method and path:** `POST https://dummyjson.com/products/add`.
- **Auth:** none in Phase 1/2 (no auth exists).
- **Headers:** `Content-Type: application/json`.
- **Request body (`CreateProductRequest`):**

| Field | Type | Required | Constraints / source |
|---|---|---|---|
| `title` | string | yes | Trimmed, 3–100 characters from Step 1 Product title |
| `brand` | string | yes | Trimmed, required from Step 1 Brand |
| `category` | string | yes | One slug returned by `GET /products/categories`; Step 1 Category select |
| `description` | string | yes | Trimmed, required, min 20 characters from Step 1 Description |
| `price` | number | yes | Greater than 0 from Step 2 Base price |
| `stock` | number | yes | Integer ≥ 0 from Step 2 Stock quantity |
| `discountPercentage` | number | yes | 0–99; blank Discount (%) becomes `0` |
| `variations` | `Variation[]` | yes | May be empty; each `{ color: string (trimmed), size: string (trimmed), sku: string matching ^SKU-[A-Z]{3}-[0-9]{4}$, extraPrice: number }`; `sku` unique case-insensitively across rows; blank `extraPrice` becomes `0` |
| `weight` | number | yes | Greater than 0 (kg) from Step 3 |
| `dimensions` | `{ width: number; height: number; depth: number }` | yes | Each greater than 0 (cm) from Step 3 |
| `requiresSpecialHandling` | boolean | yes | Step 3 checkbox; default `false` |
| `hazardousMaterialDisclaimer` | boolean | conditional | Present and `true` only when `requiresSpecialHandling` is true; omitted otherwise |
| `specialShippingNotes` | string | conditional | Present only when `requiresSpecialHandling` is true; trimmed min 10 characters; omitted otherwise |

No `id`, `sku`, `rating`, `thumbnail`, `availabilityStatus`, `isSessionLocal` or review fields are
sent. The request is the union of every Step 1–3 field after validation; it has no `supplier` field.
Blank optional fields normalize exactly as in Phase 1 defaults (`discount` and `extraPrice` → `0`);
required fields never send blank strings.

- **Success response:** HTTP `201` (observed live with `curl -X POST`). DummyJSON returns a partial
  echoed object with only a subset of the sent fields, for example:
  `{"id":195,"title":"Spec Probe Widget","price":19.99,"discountPercentage":5,"stock":7,
  "description":"...","brand":"ProbeCo","category":"smartphones"}`.
  Observed constraints to rely on: status `201`; `id` is always `195` on repeated probes; the
  response omits `variations`, `weight`, `dimensions`, `requiresSpecialHandling`,
  `hazardousMaterialDisclaimer`, `specialShippingNotes`, `sku`, `rating` and `thumbnail`. Any HTTP
  2xx is accepted as success and the body is ignored for identity/synthesis; the create request uses
  a text response handler so an empty or non-JSON 2xx body is still success, and `queryFn` returns
  the app type `{ ok: true }`. The session product is built from validated request values in §6,
  never from the response `id` or echoed fields.
- **Error responses:** any non-2xx status is `ApiError { kind: "http", status }`; DummyJSON error
  bodies are `{ "message": string }` (not RFC 7807) and are never displayed raw; fetch rejection is
  `ApiError { kind: "network" }`. The 20% simulated failure is `ApiError { kind: "simulated" }` and
  is drawn before the base query. There is no 404/409/422 success path; every non-2xx triggers the
  create failure branch in §4.4 and the error Toast copy. No automatic retry is configured; only the
  Toast `Retry` action repeats the same request body once per click and is disabled while pending.
- **Idempotency:** DummyJSON has no idempotency key and does not persist the product; a repeated
  POST always returns 201/id 195. The UI enforces one in-flight create per page session and reuses a
  single synthesized local product per attempt, so Retry cannot add a duplicate row. A second create
  is a new local product identity.
- **Pagination:** none for POST.

### 5.3 Priming read for the directory page

`/products/new` runs the existing `getProducts` query with `{ limit: 12, skip: 0 }` while mounted
(decision 13A) through `useLazyGetProductsQuery().trigger({ limit: 12, skip: 0 }, true)` once on
mount (`preferCacheValue: true`, so cache-fresh data resolves without a request), catches the
trigger promise to avoid unhandled rejection, and keeps its state subscription. It follows the Phase
1 query contract:
`GET /products?limit=12&skip=0`, `200` returns `{ products: Product[12], total: 194, skip: 0,
limit: 12 }`, no auth, no `sortBy`/`order`. RTK Query dedupes it if that exact query is already fresh
in cache; otherwise it is one request per wizard mount. `Continue`/`Back`/`Review`/`Edit` never wait
for it. `Save product` is disabled while it is fetching or failed; a failed priming query shows
`Couldn't load the directory. Try again.` with `Retry` in Step 4 and blocks POST/queueCreate/draft
clear until a retry succeeds. If priming succeeds the cache entry is guaranteed for the optimistic
insert. Reads are never subject to the 20% simulated failure.

### 5.4 Local-only operations for `isSessionLocal` products

These operations have no HTTP endpoint. They are contract events in the local RTK Query cache and
share the Phase 1 UI semantics:

| Operation | Event contract | Failure contract |
|---|---|---|
| Create (optimistic insert) | `patchProductCreate(store, product)` prepends the product to a cached `getProducts({ limit: 12, skip: 0 })` page without dropping cached rows (renderer slices to 12 visible), increments `total` by 1; no-op if product id exists; returns a CachePatch whose `undo()` restores the exact prior snapshot | On 20% simulated or HTTP/network failure, call `undo()`; draft remains; Toast `Couldn't create product` / `Your draft is still saved in this tab. Try again.` with Retry |
| Edit (`PUT` bypass) | Optimistic `patchProductUpdate` updates every cached entry containing the negative id; preserve `isSessionLocal: true`; no `PUT` call; draw the 20% simulated check | On simulated rejection, `patch.undo()`; Toast `Couldn't update product` / `Rolled back to the previous values.` with Retry; Retry repeats local update with fresh draw |
| Delete (`DELETE` bypass) | Optimistic `patchProductDelete` removes row and decrements total; no `DELETE` call; draw the 20% simulated check | On simulated rejection, `patch.undo()`; Toast `Couldn't delete product` / `Rolled back to the previous list.` with Retry; Retry repeats local removal with fresh draw |

Session-created rows patch the cached default first page as above. After a create succeeds
(`completeCreate` sets `sessionLocalCreated: true`), search, category and sort views overlay matching
session rows from that cached default page on top of full server results (§4.6): the server-paged plan
is expanded with `toFullListPlan` to `limit: 0` + client slicing, session rows filter by title
substring, merge session-first (dedupe by id), then `applyClientStage` applies category/sort/page and
computes combined totals/ranges/pagination. Default unfiltered page 1 stays on the cached paged path;
default page 2+ still uses server `skip=(page-1)*12` without reindexing, so while a session row is on
page 1 the original 12th server row is hidden from visible pages and page 1 `total` reads 195 over
server 194 rows (remaining default-page limitation). Local edit/delete in filtered/sorted views
updates/removes the overlay immediately via the default-page cache patch with zero GET/PUT/DELETE;
deleting the last session row keeps `sessionLocalCreated` true so no refetch happens; reload clears
the flag/cache and returns 194 API rows. `isSessionLocal` is absent/false for all API-origin products,
which continue to use Phase 1 §5.2/§5.3 HTTP mutations. `patchProductCreate` only targets the default
first-page cache entry; if that entry is missing, it returns a no-op undo and the create attempt still
submits.

## 6. Data model

Phase 2 has no database and no migrations; all new state is client-side. The `Product` model from
Phase 1 §6 is extended with one optional field and the wizard adds draft/session types.

### 6.1 `Product` extension

| Field | Type | Nullability | Source / rule |
|---|---|---|---|
| `isSessionLocal` | boolean | optional; absent = API product | `true` only on a synthesized product created in this page session; preserved through local edit; never sent to DummyJSON |

All Phase 1 `Product` fields remain required as defined in Phase 1 §6. A synthesized session product
fills them as follows:

| Field | Synthesized value |
|---|---|
| `id` | Negative integer from the session allocator in `src/lib/session-product.ts`: `-1`, `-2`, ... unique for the page session; reset on full reload together with the in-memory RTK cache |
| `title`, `brand`, `category`, `description` | Trimmed Step 1 values |
| `price`, `stock`, `discountPercentage` | Step 2 numeric values; blank discount becomes `0` |
| `rating` | `0` (not entered by the wizard) |
| `sku` | Product-level display key built by `buildProductSku({ category, brand, title, sequence })` in `src/lib/product-sku.ts`: `CAT-BRD-TITLE-NNN` where `CAT` = first 3 letters of category slug uppercase (`groceries` → `GRO`, `home-decoration` → `HOM`), `BRD` = first 3 letters of brand (letters only uppercase; `BRD` when blank/short), `TITLE` = first 3 letters of title (letters only uppercase; `PRD` when blank/short), `NNN` = 3-digit session sequence (`001`, `002`, ...). Examples: `GRO-BRD-WAT-042`, `HOM-LUM-DES-001`, `SMA-PRO-SPE-001`; matches `SESSION_PRODUCT_SKU_PATTERN = /^[A-Z]{3}-[A-Z]{3}-[A-Z]{3}-[0-9]{3}$/`; distinct from variation SKUs (`SKU-XXX-0000` rule unchanged) |
| `weight`, `dimensions` | Step 3 numeric values |
| `availabilityStatus` | Derived from stock with the Phase 1 rule: `0` → `"Out of Stock"`, `1–12` → `"Low Stock"`, `≥13` → `"In Stock"` |
| `thumbnail` | `""` (empty; initials tile used per Phase 1) |
| `variations` | Step 2 rows copied as `{ color, size, sku, extraPrice }` objects |
| `requiresSpecialHandling` | Step 3 boolean |
| `hazardousMaterialDisclaimer`, `specialShippingNotes` | Present only when fragile is true: disclaimer `true`; notes trimmed; omitted when false (same rule as Phase 1 edit) |
| `isSessionLocal` | `true` |

### 6.2 Wizard schema types

These shared types replace the Phase 1 `EditProductFormValues`/`EditStep` aliases and are
re-exported where consumers need them; form/schema types are owned by
`src/lib/product-wizard-schema.ts`, request/response types by `src/types/product.types.ts`, and
draft state types by `src/store/product-draft-slice.ts` (imports are updated everywhere):

| Type | Shape |
|---|---|
| `ProductWizardStep` | `1 \| 2 \| 3 \| 4` |
| `VariationFormRow` | `{ color: string; size: string; sku: string; extraPrice: string }` |
| `ProductWizardFormValues` | `{ title: string; brand: string; category: string; description: string; price: string; stock: string; discount: string; variations: VariationFormRow[]; weight: string; width: string; height: string; depth: string; requiresSpecialHandling: boolean; hazardousMaterialDisclaimer: boolean; specialShippingNotes: string }` |
| `ProductDraft` | `{ schemaVersion: 1; values: ProductWizardFormValues; currentStep: ProductWizardStep; savedAt: string }` |
| `PendingCreate` | `{ product: Product; request: CreateProductRequest; queuedAt: number }` (`queuedAt` is epoch ms, used for the 5-second handoff expiry) |
| `CreateProductRequest` | `UpdateProductRequest` shape from Phase 1 (same 13 fields, conditional keys omitted when fragile is false); exported from `src/types/product.types.ts` |
| `CreateProductResponse` | `{ ok: true }` — the app never reads the DummyJSON echo body; `products-api` type documents the raw optional echo shape `{ id?: number; title?: string; price?: number; stock?: number; description?: string; brand?: string; category?: string; discountPercentage?: number }` for reference only |

Form defaults (`EMPTY_PRODUCT_FORM_VALUES` in `src/lib/product-wizard-defaults.ts`): every string field
is `""`, `variations: []`, `requiresSpecialHandling: false`, `hazardousMaterialDisclaimer: false`,
`specialShippingNotes: ""`, `category: ""`. Validation is the concatenation of the same three step
schemas (`basicInfoSchema`, `pricingStockSchema`, `shippingSchema`) now using owner 3A's
`SKU_PATTERN = /^SKU-[A-Z]{3}-[0-9]{4}$/`; error messages and hints stay exactly those already in
Phase 1 §8.6 (`Use SKU-XXX-0000`, `Duplicate SKU code`, `Hazardous material disclaimer must be
checked`, and the rest). `productToFormDefaults` works unchanged for API products and session
products; `toCreateProductRequest` converts Step 1–4 form strings to numeric `CreateProductRequest`.

### 6.3 Redux state and localStorage draft

The store carries Phase 1's slices plus the `draft` slice and the in-memory `sessionEdits` overlay;
`configureStore` becomes
`{ filters: filtersReducer, ui: uiReducer, draft: productDraftReducer, sessionEdits: sessionEditsReducer, api: productsApi.reducer }`
in `src/store/index.ts`.

| Store key / storage | Shape | Owner | Persistence |
|---|---|---|---|
| Redux `draft` | `{ savedDraft: ProductDraft \| null; pendingCreate: PendingCreate \| null; sessionLocalCreated: boolean }`, initial `{ savedDraft: null, pendingCreate: null, sessionLocalCreated: false }` | `src/store/product-draft-slice.ts` via `createSlice` | `savedDraft` is mirrored to localStorage; `pendingCreate` is a one-way handoff to ProductsDirectory and is cleared immediately on consumption; `sessionLocalCreated` is memory-only, set true by `completeCreate()`, never cleared by local edit/delete/discard/pending clear, and resets on reload |
| `localStorage` `stockroom.product-draft.v1` | JSON `ProductDraft` exactly `{ schemaVersion: 1, values, currentStep, savedAt }` | `src/lib/product-draft-storage.ts` (read/write/clear and structural Yup schema) | Same-origin browser storage; no expiry; one draft; overwritten on each autosave; removed on Discard, on exact blank defaults at Step 1, on successful create, and on invalid/old-version read |
| Redux `sessionEdits` | `{ byId: Record<number, Product> }`, initial `{ byId: {} }`, records successful server-origin optimistic edits by product id (owner 22A) | `src/store/session-edits-slice.ts` via `createSlice` | Memory-only; resets on reload; preview merges the stored overlay over fetched/cached server detail |
| Redux `filters`, `ui`, `api` | Unchanged Phase 1 shapes | Phase 1 files | Phase 1 (memory; `api` cache `keepUnusedDataFor: 86400`) |

`product-draft-slice.ts` reducers: `hydrateDraft(state, PayloadAction<ProductDraft | null>)` sets
`savedDraft`; `saveDraft(state, PayloadAction<ProductDraft>)` replaces `savedDraft`; `discardDraft()`
sets `savedDraft: null`; `queueCreate(state, PayloadAction<PendingCreate>)` sets `pendingCreate` only
when it is null; `clearPendingCreate()` sets `pendingCreate: null`; `completeCreate()` clears `savedDraft` and
`pendingCreate` and sets `sessionLocalCreated: true`. Selectors `selectSavedDraft`,
`selectPendingCreate`, `selectSessionLocalCreated`, `selectDraftTitle` (trimmed title or
`Untitled product`) are exported. The storage schema validates only JSON structure/types and
`schemaVersion === 1` (not required-field rules, because intentionally incomplete drafts are valid);
any structural/version error removes the key and behaves as no draft. No `localStorage` access exists
inside reducers.

`src/lib/session-product.ts` owns module-level `nextSessionProductSequence` starting at 1 for each
page load and exports `allocateSessionIdentity(values)` returning
`{ id: -sequence, sku: buildProductSku({ category: values.category, brand: values.brand, title: values.title, sequence }) }`
from `src/lib/product-sku.ts` plus a test reset hook; `buildCreatedProduct(values, identity)` returns
the full synthesized `Product` in §6.1. The `product-sku.ts` builder strips non-letters, uppercases
and takes the first 3 letters for category/brand/title codes (fallbacks `GEN`/`BRD`/`PRD`) and pads
the session sequence to 3 digits; this reproduces the DummyJSON pattern verified across all 194 API
products (e.g. `GRO-BRD-WAT-042`). No server id or counter is stored; reload resets both the sequence
and the cache, which is the intended session-local behavior.

### 6.4 Migration and destructiveness

No database migration exists. Existing Phase 1 localStorage keys are neither read nor written. A
stored draft with a missing/unsupported `schemaVersion` is deleted (not migrated); there is no
previous draft version. Phase 1 memory-only cache semantics stay intact except the optimistic create
insert and local edit/delete patches listed in §5.4. All optimistic mutations are session-local and
undoable; Draft Discard and successful create deletion of the localStorage key are the only
destructive client operations. Nothing is written to `sessionStorage`, IndexedDB, cookies or any
server store.

## 7. Backend implementation

Not applicable: Phase 2 is frontend-only, has no backend module, database, queue, job, server action
or API route handler. The only server-side code remains the Next.js App Router shell from Phase 1
§7/§8.1: `src/app/products/new/page.tsx` is a server page exporting metadata `title: "New product"`
and rendering the client `NewProductPage`; `src/app/products/new/loading.tsx` is the route skeleton;
the existing `src/app/products/error.tsx` boundary covers render errors for child route
`/products/new`; `src/proxy.ts` and the CSP/security headers are unchanged. Client components call
`https://dummyjson.com` directly through the RTK Query slice. No server-side validation, session,
auth, persistence or PII logging is added; all draft storage and session product identity live in
the browser as described in §6 and §8.

## 8. Frontend implementation

### 8.1 Routes, files and module boundaries

Phase 1 is already implemented in the repo; every shared promotion below follows the frontend
convention's Rule 2 (promote on the second consumer to the folder matching its kind) and removes the
route-private originals plus their moved tests so one copy remains.

| File / module | Boundary | Responsibility |
|---|---|---|
| `src/app/products/new/page.tsx` | Server page | Default export; exports metadata `title: "New product"`; renders `<NewProductPage />`; no server data fetch, no redirect |
| `src/app/products/new/loading.tsx` | Server loading | Route-transition fallback rendering `<NewProductPageSkeleton />`; not an in-page Suspense fallback |
| `src/app/products/new/_components/NewProductPage.tsx` | Client (`"use client"`) | The single route client entry: calls `useProductWizardForm({ mode: "create", defaultValues: EMPTY_PRODUCT_FORM_VALUES })` to own the RHF instance, passes its `methods` to `use-product-draft` and `ProductWizardForm`, runs `use-new-product-submit` with the same methods, renders `NewProductHeader` / primes the directory query, renders `ProductWizardStepper` + `ProductWizardForm` and conditionally `NewProductPageSkeleton` / `ResumeDraftDialog`; owns current step |
| `src/app/products/new/_components/NewProductHeader.tsx` | Client-safe (no hooks) | `StockroomBrand`, H1 `New product`, subtitle `Draft saves automatically. Leave and come back any time.` at ≥768; max-width 1024 shell per §8.4 |
| `src/app/products/new/_components/NewProductPageSkeleton.tsx` | Server-safe skeleton | Matches the wizard header/stepper/card layout while the draft store is read and for `loading.tsx`; fixed placeholders mirror the Step 1 card fields (title 86px, Brand/Category columns 86px, Description 134px, 24px padding; 386px card height ≥768, stacked phone heights), no images/icons, `aria-busy` + one `sr-only` status |
| `src/app/products/new/_components/ResumeDraftDialog.tsx` | Client | Native `<dialog>` 342×188; title/body/Quiet Discard/Primary Resume; no X; Escape/backdrop no-op; focus trap and initial focus Resume; receives draft title + `onResume`/`onDiscard` |
| `src/app/products/new/_hooks/use-product-draft.ts` | Client hook | Receives `methods` and `setCurrentStep`; mount effect reads/validates `localStorage`, dispatches `hydrateDraft`, calls `methods.reset(draft.values)` + `setCurrentStep(draft.currentStep)` when a draft exists, exposes `{ hydrated, isPromptOpen, draftTitle, resolveResume, resolveDiscard, autosave handlers }`; subscribes to RHF values/step and saves; pauses while prompt open |
| `src/app/products/new/_hooks/use-new-product-submit.ts` | Client hook | Requires priming settled success (reads the lazy-query state supplied by NewProductPage), builds `CreateProductRequest` + synthesized `Product`, ensures Step 4 draft saved, dispatches `queueCreate`, pushes `/products?page=1`; exposes `isReadyToSave`/`isSubmitting`; blocks while primed not ready or a create is pending |
| `src/components/Icon.tsx` | Shared primitive | Promoted from `src/app/products/(directory)/_components/ui/Icon.tsx`; same API; imported as `@/components/Icon` |
| `src/components/ui/Badge.tsx`, `Button.tsx`, `ButtonLink.tsx`, `FieldCheckbox.tsx`, `FieldHint.tsx`, `FieldInput.tsx`, `FieldSelect.tsx`, `FieldTextarea.tsx`, `ModalDialog.tsx`, `SegmentedView.tsx`, `SkeletonAvatar.tsx`, `SkeletonButton.tsx`, `SkeletonImage.tsx`, `SkeletonText.tsx`, `Toast.tsx` | Shared generic primitives | Promoted from the route's `_components/ui`; `ButtonLink.tsx` is new (Next `<Link>` with the Button visual variants/sizes and `aria`/keyboard semantics); no domain imports |
| `src/components/products/StockroomBrand.tsx` | Shared domain UI | Brand mark 32×32 + wordmark `Stockroom`; used by `ProductsTopbar` and `NewProductHeader` after the second consumer appears |
| `src/components/products/ProductWizardForm.tsx` | Shared domain UI (client) | Presentational RHF form shell; receives `methods: UseFormReturn<ProductWizardFormValues>` from its parent (never calls `useForm` itself), `mode`, `currentStep`, `categoryLabel`, `onStepChange`, `onCancel?`, `onCategoryChange?`, `onSubmit`; renders FormProvider, current step fields, actions, validation/focus; create hides Cancel on Step 1 and shows Continue; edit keeps Phase 1 Cancel and Save changes |
| `src/components/products/ProductWizardStepper.tsx` | Shared domain UI (client) | Existing Edit stepper renamed/shared: horizontal 720×28 at ≥768 with labels `Basic info`, `Pricing & stock`, `Shipping`, `Review`; compact 358×30 progress bar at <768; `aria-label="Product steps"` in create and `"Edit steps"` in edit; current step `aria-current="step"` |
| `src/components/products/ProductWizardReview.tsx` | Shared domain UI (client) | Existing Edit review renamed/shared; headings `1 - Basic information`, `2 - Pricing & variations`, `3 - Shipping & supplier`, Edit ghost buttons, variation list; owner 14 keeps wording aligned between create/edit |
| `src/components/products/ProductWizard/StepBasicInfo.tsx`, `StepPricingStock.tsx`, `StepShipping.tsx`, `VariationsField.tsx`, `CategoryField.tsx` | Shared domain UI (client) | Existing Edit step components moved/shared; all fields/rules in §8.6; CategoryField uses shared categories hook; IDs are `product-wizard-*` (create and edit both use the shared instance ID pattern) |
| `src/hooks/use-product-categories.ts` | Shared hook | Promoted from `src/app/products/(directory)/_hooks`; RTK Query `getCategories` wrapper used by CategoryField and directory |
| `src/hooks/use-product-wizard-form.ts` | Shared hook | Owns the single `useForm<ProductWizardFormValues>` call with shared Yup resolver, provided defaults and `mode: "onSubmit"`; returns `UseFormReturn<ProductWizardFormValues>` plus a category watch helper to NewProductPage (create, then passed to ProductWizardForm/use-product-draft) and EditProductDialog (edit); no component calls `useForm` itself |
| `src/lib/product-wizard-schema.ts` | Shared pure module | `ProductWizardStep`, `VariationFormRow`, `ProductWizardFormValues`, step schemas and combined schema; `SKU_PATTERN` import |
| `src/lib/product-wizard-defaults.ts` | Shared pure module | `EMPTY_PRODUCT_FORM_VALUES`, `productToFormDefaults`, `toUpdateProductRequest`, `toCreateProductRequest` |
| `src/lib/product-draft-storage.ts` | Shared pure module | `PRODUCT_DRAFT_STORAGE_KEY` + read/write/clear/validate JSON and the sole `productDraftStorageSchema` (structural types + schemaVersion); catches storage exceptions; SSR returns null; never logs values |
| `src/lib/product-sku.ts` | Shared pure module | `buildProductSku({ category, brand, title, sequence })` → `CAT-BRD-TITLE-NNN`: category/brand/title first 3 letters uppercase with `GEN`/`BRD`/`PRD` fallbacks and 3-digit session sequence; reproduces the DummyJSON pattern (`GRO-BRD-WAT-042`); unit tests cover all 24 category prefixes, normalization and fallbacks |
| `src/lib/session-product.ts` | Shared pure module | Session sequence allocator (`-1,-2...`) calling `buildProductSku` for product-level `CAT-BRD-TITLE-NNN` SKUs (`001`, `002`, ...), and `buildCreatedProduct(values, identity)`; reset-on-reload semantics; test-only reset function |
| `src/lib/product-availability.ts` | Shared pure module | Promoted Phase 1 stock-to-availability mapping used by BadgeStock and session product synthesis |
| `src/lib/product-category-options.ts`, `product-category-label.ts` | Shared pure modules | Promoted Phase 1 `category-options.ts` and `category-label.ts`; used by shared CategoryField, CategorySelect/FilterDrawer and Edit dialog |
| `src/components/products/CategoryErrorInline.tsx` | Shared domain UI | Promoted Phase 1 inline category error with Retry; second consumer is shared CategoryField |
| `src/lib/optimistic-product.ts` | Shared pure module | Promoted Phase 1 `buildOptimisticProduct`, extended to preserve `isSessionLocal` from the previous product |
| `src/store/product-draft-slice.ts` | Redux slice | Draft state/reducers/selectors in §6.3 including memory-only `sessionLocalCreated` (set by `completeCreate`, exported via `selectSessionLocalCreated`); no storage side effects |
| `src/store/index.ts` | Redux store | Adds `draft: productDraftReducer` alongside `filters`, `ui`, `api`; existing middleware/typed hooks unchanged |
| `src/store/api/simulated-failure.ts` | Shared API helper | Existing `drawMutationFailure()` plus new `simulateSessionMutation<T>(value: T): Promise<T>` for local edit/delete (one draw, zero HTTP, reject `{ kind: "simulated" }` or resolve value on a microtask) |
| `src/store/api/products-api.ts` | RTK Query slice | Adds `createProduct` mutation (`POST /products/add`, 20% draw, text response handler ignoring body, any 2xx → `{ ok: true }`) and `useCreateProductMutation`; all Phase 1 endpoints unchanged |
| `src/store/api/cache-patch.ts` | RTK cache helpers | Adds `patchProductCreate` (prepend to cached default first page without dropping rows; no-op if id present; undo restores exact snapshot); existing update/delete helpers unchanged/preserve `isSessionLocal` |
| `src/constants/inventory.ts` | Constants | `SKU_PATTERN = /^SKU-[A-Z]{3}-[0-9]{4}$/` (variation SKUs); `SESSION_PRODUCT_SKU_PATTERN = /^[A-Z]{3}-[A-Z]{3}-[A-Z]{3}-[0-9]{3}$/` (synthesized product SKUs); `PRODUCT_DRAFT_STORAGE_KEY = "stockroom.product-draft.v1"`; `PRODUCT_DRAFT_SCHEMA_VERSION = 1`; existing constants unchanged |
| `src/types/product.types.ts` | Shared types | `Product.isSessionLocal?: boolean`; `CreateProductRequest` (same fields as `UpdateProductRequest`); `CreateProductResponse = { ok: true }` (response body ignored); existing types unchanged |
| `src/app/products/(directory)/_components/EditProductDialog.tsx` | Client route component (edit) | Calls `useProductWizardForm({ mode: "edit", defaultValues: productToFormDefaults(product) })`, passes `methods`/`onCategoryChange` into shared `ProductWizardForm mode="edit"`, and watches category to keep the `<sku> - <category> - step N of 4` subtitle current; keeps Phase 1 modal/sheet header, focus/close behavior, measured step-1 height, Cancel/Escape discard without draft; all old imports updated to shared paths; originals deleted |
| `src/app/products/(directory)/_components/ProductsTopbar.tsx` | Client-safe route component | Uses shared `StockroomBrand` and `ButtonLink`; adds Primary+Plus compact `New product` link to `/products/new` per D-9; no other page action; header dimensions per §8.4 |
| `src/app/products/(directory)/_hooks/use-products-results-model.ts` | Client results derivation | Reads `selectSessionLocalCreated` and session rows from the cached default page; when the flag is true and search/category/sort is active, upgrades the plan with `toFullListPlan`, filters session rows by title substring, merges session-first dedupe with full server data, and runs `applyClientStage` (category/sort/page) so totals/ranges/pagination include session rows; default unfiltered page keeps retained-row slicing (`products.slice(0, PAGE_SIZE)`); tests in §11 |
| `src/app/products/(directory)/_lib/query-plan.ts` | Pure query plan | Phase 1 `buildQueryPlan`/`applyClientStage` unchanged; adds `toFullListPlan(plan)` (`limit: 0`, `mode: "client"`, drop `skip`, keep `sortBy`/`order`; existing client plans unchanged) and allows `mode: "client"` for `getProducts`; tests cover all server/client plan shapes |
| `src/app/products/(directory)/_lib/session-overlay.ts` | Pure overlay helpers | `isSessionLocalProduct`, `matchesSessionSearch(product, search)` (trimmed case-insensitive title substring mirroring DummyJSON search), `mergeSessionOverlayProducts(session, server)` (session-first, dedupe by id, no input mutation); unit tests cover matching/dedupe order |
| `src/app/products/(directory)/_components/ProductsDirectory.tsx` | Client directory | Consumes `pendingCreate` from draft slice with a layout effect (`patchProductCreate`, then `clearPendingCreate`) and triggers the create attempt; keeps Phase 1 directory rendering/dialogs/toasts; no other routing change |
| `src/app/products/(directory)/_hooks/use-product-mutations.ts` | Client hook | Adds create attempt (success/failure/Retry/toasts/draft clear) and local branches for `isSessionLocal` edit/delete with 20% simulation; API-product paths unchanged; exposes pending ids |
| `src/app/products/(directory)/_hooks/use-product-categories.ts` | Removed | Moved to `src/hooks/use-product-categories.ts`; all imports updated |
| Tests | Moved/updated | Existing `*.test.tsx` move with shared primitives/wizard files and update imports; new tests in §11 |

Server/client boundary rules: `src/app/products/new/page.tsx` and `loading.tsx` stay server; only
`NewProductPage.tsx` and its client children use hooks/`"use client"`; `StockroomBrand`,
`NewProductHeader`, `NewProductPageSkeleton` remain hook-free and SSR-safe. Every browser API call
(`localStorage`, `matchMedia`, `window`) lives inside effects or event handlers, never during render
(hydration safety). Root layout keeps `force-dynamic`, Inter via `next/font`, CSP/nonce proxy and the
existing security headers. No route handler, server action or server-only data fetch exists. Every
`.tsx` file exports exactly one React component; shared/primitives use PascalCase `.tsx`; hooks and
pure modules keep kebab-case `.ts`; ESLint route-private import rule is satisfied because both
routes import only from `src/components`, `src/hooks`, `src/lib`, `src/store` and their own folders.

### 8.2 Store, mutation, cache and submission mechanics

- **Draft slice:** state/reducers/selectors are exactly §6.3. `use-product-draft` is the only caller
  of `product-draft-storage` on the wizard side; ProductsDirectory/useProductMutations calls
  `clearStoredDraft()` only on create success. Draft values are never put in the URL; the wizard has
  no route params. `pendingCreate` is the only cross-route handoff and is cleared synchronously as
  soon as ProductsDirectory consumes it.
- **Priming:** `NewProductPage` calls `useLazyGetProductsQuery()` and triggers
  `{ limit: 12, skip: 0 }` once on mount with `preferCacheValue: true` (`trigger(args, true)`),
  attaching a no-op catch to the promise, and renders from the subscribed query state
  (`isFetching`/`isSuccess`/`isError`). If the cache already holds a fresh default page no request
  is sent and the query resolves successfully; Retry calls `trigger(args, true)` again. While priming is fetching, `Save product` is disabled; if it fails, Step 4 shows
  `Couldn't load the directory. Try again.` with `Retry` which re-calls `trigger(args, true)`; Save stays
  disabled until successful. Continue/Back/Review/Edit never wait for priming. There is no automatic
  priming retry. Only one priming request can exist per route mount because RTK Query dedupes the
  same args.
- **Synthesized product identity:** `allocateSessionIdentity(values)` returns negative integer ids
  and product-level `CAT-BRD-TITLE-NNN` SKUs via `buildProductSku` (§6.1) in order; `use-new-product-submit`
  passes validated category/brand/title values; `buildCreatedProduct` uses the rules in §6.1 and
  validates again through the form schema before submit. `POST` response id `195` and partial fields
  are ignored for identity. The product-level sku is display-only; variation SKUs remain the entered
  ones under `SKU_PATTERN`.
- **Create queue and navigation:** on valid Step 4, `use-new-product-submit` only runs when priming
  is successful: (a) ensures `saveDraft`/`writeDraft` holds the Step 4 draft, (b) calls
  `queueCreate({ product, request, queuedAt: Date.now() })`, and (c) `router.push("/products?page=1",
  { scroll: false })`. It does not call any mutation itself. `Save product` is disabled while priming
  is not successful or while `pendingCreate` is non-null/a create attempt is pending; its label is
  `Saving…` only during the click-to-navigation handoff and while pendingCreate blocks. A second
  queue request is a no-op. The form receives no success callback that clears the draft; clearing is
  owned by the directory attempt so failed attempts preserve the draft.
- **Directory consumption and optimistic cache:** `ProductsDirectory` selects `pendingCreate` from
  the `draft` slice. It ignores a handoff older than 5 seconds (`queuedAt`) and dispatches
  `clearPendingCreate()` without a request. In a `useLayoutEffect(function
  applyPendingCreateOptimistically)` guarded by a `consumedLocalIdsRef` set (idempotent under React
  StrictMode double-invoke), it calls `patchProductCreate(store, pendingCreate.product)` and stores
  the returned `CachePatch` in a ref, then dispatches `clearPendingCreate()`. `patchProductCreate`
  searches cached list entries for `getProducts` with `args.limit === 12`, `args.skip` absent or 0,
  and `sortBy`/`order` absent; it returns `{ undo() {} }` if no entry exists or if `product.id` is
  already present; otherwise it prepends the product without slicing/dropping existing rows,
  increments `total` by 1, and returns an undo closure restoring the exact prior cached page. The
  results renderer (default page path) displays `products.slice(0, PAGE_SIZE)` while session rows
  exist so the visible page carries 12 rows and retained tail rows return when a session row is
  deleted. A mount `useEffect` starts the attempt once per local id; rerenders never restart it.
  All optimistic errors call `patch.undo()` and clear pending.
- **Create mutation:** `products-api.ts` adds
  `createProduct: builder.mutation<CreateProductResponse, { request: CreateProductRequest }>()`
  (`CreateProductResponse = { ok: true }`) with `queryFn`: call `drawMutationFailure()` first;
  true → return `{ error: { kind: "simulated" } }` without network; false → call `baseQuery` with
  `{ url: "/products/add", method: "POST", body: request, responseHandler: (response) =>
  response.text() }` so any HTTP 2xx body (including empty/non-JSON) resolves; error → return
  normalized `ApiError`; any non-error result → return `{ data: { ok: true } }` ignoring the body.
  No PII is read or stored; no tags/invalidation. The 20% constant is
  `SIMULATED_FAILURE_RATE = 0.2`.
- **Create attempt (`useProductMutations`):** exposes an async create attempt used by the
  directory effect and by Toast Retry. On start: `markPending(product.id)` (if already pending, no-op),
  the optimistic row is already in cache from the layout effect on the first attempt or re-inserted
  by `patchProductCreate` on Retry; call `createProductMutation({ request }).unwrap()`. Success:
  clear pending; `completeCreate()` clears saved draft + pendingCreate; `clearStoredDraft()` removes
  the localStorage key; enqueue success Toast `Product created` / `<title> added to the directory.` with
  `tone: "success"`, no action, 4000 ms. Failure: `patch.undo()`; clear pending; leave draft untouched
  in Redux/localStorage; enqueue error Toast `Couldn't create product` /
  `Your draft is still saved in this tab. Try again.`, `actionLabel: "Retry"`, 8000 ms; Retry disables itself and
  calls the same attempt with `fromRetry` true, which first re-applies `patchProductCreate` (unless
  already present), marks pending and repeats the mutation with a fresh draw. No automatic retry.
  Attempts use the existing single FIFO toast queue; a concurrent update/delete toast queues behind.
- **Local edit/delete branches:** `src/store/api/simulated-failure.ts` exports
  `simulateSessionMutation<T>(value: T): Promise<T>` (draws `drawMutationFailure()`; true rejects
  with `{ kind: "simulated" }`, false resolves `value` on a microtask) so tests can assert one draw
  and zero HTTP. In `useProductMutations`, for `product.isSessionLocal === true`, the runtime's
  update/delete request functions call that helper instead of `updateProductMutation` /
  `deleteProductMutation`, returning the synthetic `{ id, title, price }` or `{ id, title }` value.
  The existing optimistic snapshot/patch/rollback/pending/toast code runs around those branches with
  no network. For API products (`isSessionLocal` absent/false) the existing hooks and network paths
  are untouched. `buildOptimisticProduct` copies `isSessionLocal: previous.isSessionLocal` so a local
  product stays local after any edit; an edit changing variations/conditional fields keeps them in
  the cache and the next Edit prefill reads them through `productToFormDefaults`. Local delete uses
  `patchProductDelete`; no `DELETE` request.
- **Cache helpers:** `patchProductUpdate`/`patchProductDelete` remain Phase 1 logic; they now operate
  on negative-id session rows too. `patchProductCreate` is new as described; no caching of an `undo`
  function across route unmounts (the patch object lives only in ProductsDirectory's ref). Response
  transforms still strip PII from list queries; create request and response have no review fields.
- **No double submit:** Save is disabled while submitting/pending; `queueCreate` accepts one payload;
  the directory attempt guard prevents a second attempt for the same local id; Retry is disabled by
  the toast queue until the prior attempt settles (existing Phase 1 toast action disabled pattern).
  Draft autosave is paused while the Resume dialog is open and disabled after the form unmounts.
- **Session overlay and effective query plan:** `useProductsResultsModel` selects
  `selectSessionLocalCreated` and cached default-page data with `productsApi.endpoints.getProducts.select({ limit: PAGE_SIZE, skip: 0 })`.
  When `sessionLocalCreated` is true and search, category or sort is active, it calls
  `toFullListPlan(plan)`, fetches the full matching server list (`limit: 0`, no `skip`), filters
  cached default-page session rows by `matchesSessionSearch`, merges them session-first with dedupe
  by id, and derives `visibleProducts`/`derivedTotal` via `applyClientStage`. Default unfiltered
  first page keeps the original paged plan and retained-row slicing; local edit/delete in filtered
  views updates the default cache and overlay without extra requests; deleting the last session row
  keeps the flag true and the full-list plan active. Reload resets flag/cache to Phase 1.

### 8.3 Draft hook and hydration timeline

- **Single form owner:** `NewProductPage` (create) and `EditProductDialog` (edit) each call
  `useProductWizardForm`; that hook is the only caller of `useForm<ProductWizardFormValues>` and
  returns `UseFormReturn` methods. Both pass the same `methods` into shared `ProductWizardForm` (a
  presentational shell that never calls `useForm`) and into their own wiring. On create,
  `use-product-draft` receives `methods` and `setCurrentStep`, uses `watch`/`getValues`/`reset`
  (including `methods.reset(draft.values)` on hydration), and returns the restored step; on edit,
  `EditProductDialog` watches `category` through the returned helper and passes `onCategoryChange`
  so the `<sku> - <category> - step N of 4` subtitle updates while the form stays presentational.
- `NewProductPage` is a client component; `use-product-draft` initialises `hydrated=false`. During
  that render it renders `NewProductHeader` and `<NewProductPageSkeleton />`; no form inputs exist
  yet, so no watch/autosave subscription runs.
2. In a mount effect (`useEffect(function loadSavedDraftOnce)`): if `typeof window === "undefined"`
   return; call `readProductDraft()` which wraps `localStorage.getItem` in try/catch, JSON-parses,
   validates with `productDraftStorageSchema`, and returns `ProductDraft | null`; malformed or
   version-mismatched data causes `clearProductDraft()` and returns null. When a draft is returned,
   dispatch `hydrateDraft(draft)`, call `methods.reset(draft.values)` to load the stored values into
   the RHF instance, call `setCurrentStep(draft.currentStep)` to restore the step, then set
   `hydrated=true`; with no draft, keep `EMPTY_PRODUCT_FORM_VALUES`/step 1 and set `hydrated=true`.
   `readProductDraft` is never called during render.
3. If the hydrated draft is non-null: `isPromptOpen=true`, the form is already populated with
   `draft.values` and the restored step from step 2, and `ResumeDraftDialog` is open. Autosave
   subscription is not attached until `isPromptOpen` is false. While open, form inputs behind the
   native modal are inert via `<dialog>` focus trapping and `inert` background rules.
4. Resume: `resolveResume()` closes prompt, leaves Redux draft and form values untouched, attaches
   the autosave subscription, and focuses the first focusable field in the restored step card
   (or the H1 if the step has none — Review has Edit buttons, so focus its first Edit button).
   Discard: `resolveDiscard()` dispatches `discardDraft()`, calls `clearProductDraft()`, calls RHF
   `reset(EMPTY_PRODUCT_FORM_VALUES)`, sets step 1, sets prompt false, attaches the subscription and
   focuses the `Product title` input. No POST is sent in either branch.
5. No draft: `hydrated=true`, step 1 blank form with `EMPTY_PRODUCT_FORM_VALUES`, subscription
   attached immediately. `useProductWizardForm` configures `useForm` with `resolver:
   yupResolver(productWizardSchema)`, `mode: "onSubmit"`, `shouldFocusError: false` (manual
   first-invalid focusing matches Phase 1). Values are
   `watch()`-subscribed; each change builds `nextDraft = { schemaVersion: 1, values: getValues(),
   currentStep: step, savedAt: new Date().toISOString() }`. If values deep-equal
   `EMPTY_PRODUCT_FORM_VALUES` and step is 1, call `discardDraft()` + `clearProductDraft()`; else
   dispatch `saveDraft(nextDraft)` and call `writeProductDraft(nextDraft)` synchronously. Step
   changes use the same path so Back/Continue/Review Edit persisting currentStep is guaranteed. The
   hook ignores write errors after catching them and never logs the draft payload.
6. On successful create, ProductsDirectory calls `completeCreate()` + `clearStoredDraft()`; if the
   wizard is not mounted this only touches storage/store. If the user revisits `/products/new`,
   hydration sees no draft. On failed create only the draft remains; a later `/products/new` mount
   opens the prompt with the saved Step 4 draft. On a full page reload while on `/products/new`, the
   component remounts, reads the stored draft, and opens the prompt; Redux memory alone is never
   relied on for refresh behavior.

### 8.4 Visual system, layout and components

All Phase 1 design tokens, palette hexes, Inter typography, radii, shadows and the C1B contrast
exception remain canonical (Phase 1 §8.4, §8.7, §8.8); no new colour or raw hex is introduced. The
Feature 2 design frames are the visual reference: `Wizard / Desktop — 1920 · Step 1`,
`Wizard / Laptop — 1280 · Step 1`, `Wizard / Tablet — 768 · Step 1`,
`Wizard / Phone — 390 · Step 1`, `Wizard / Laptop — 1280 · Step 2`,
`Wizard / Laptop — 1280 · Step 2 · SKU errors`, `Wizard / Laptop — 1280 · Step 3`,
`Wizard / Laptop — 1280 · Step 4`, `Wizard / Laptop — 1280 · Step 1 · Validation errors`,
`Wizard / Phone — 390 · Resume draft prompt`, `Wizard / Laptop — 1280 · Resume draft prompt` and
component `Dialog/Resume` (342×188, D-16), with notes D-9, D-12, D-14 and D-16. Phone/tablet
Steps 2–4 have no separate design frames; the derived responsive rules above govern them.

**Page shell and responsive layout.** The wizard page is a full page, not a dialog. Content is
capped at 1024px and centred: at 1920 x=448, at 1280 x=128; tablet inner 672 with 24px gutters; phone
inner 358 with 16px gutters. At ≥768 the vertical order is brand (top air 24), H1 `New product` at
64px (28/34), subtitle at 102px (13/18), stepper at 144px (28px tall), card at 188px; at phone the
subtitle is hidden, H1 is 17/22, stepper is the compact 30px progress bar, card follows with 16px
gutter. The header renders `StockroomBrand` (mark 32×32 + wordmark) at all breakpoints. No
breadcrumb, nav, rail or sidebar exists; the stepper and step Edit/Back controls are the wayfinding.
At ≥768 the action row is outside the card, right-aligned, with 148×44 buttons and a 12px gap; at
<768 buttons are full width, stacked (primary on the right/below as designed), with a 16px gap.

**Step card and fields.** One white surface card (`rounded-16`, padding 24 at ≥768 / 16 at phone,
border `warm-200` as in the shared step components) holds the step fields; fields use the shared
Field/Input, Field/Select, Field/Textarea and Field/Checkbox primitives. Each field is 86px tall
including its 14px hint/error line; an error replaces the hint without reflowing the card. Step 1:
Product title full width at 1024 (inner 976), Brand and Category are two 476px columns, Description
is a full-width textarea (`rows=3`, 84px min-height). Step 2: Base price, Stock quantity and Discount
in three equal 309px columns; below them the `Variations` group with column heads `COLOR`, `SIZE`,
`SKU CODE`, `EXTRA PRICE` and row controls Color 220px, Size 180px, SKU code 400px, Extra price
200px, remove icon button at the right edge; `+ Add variation` secondary button below the rows; rows
sit on a 94px pitch (100px when an error shows). Step 3: Weight alone in the first 309px cell, then
Width/Height/Depth in a three-column row; the fragile checkbox is full width; when checked, the
warm-50 conditional block appears with the uppercase caption and hazardous checkbox + notes textarea
below. Step 4: three review cards with Edit ghost buttons, values as key/value pairs; variations use
the sunken list with uppercase column header; phone cards are 358 wide with label above value and
variations stacked as two-line rows; review navigation uses the same `ProductWizardReview`.

**Responsive rules for Steps 2–4.** The design file draws Step 1 at desktop/laptop/tablet/phone and
Steps 2–4 at laptop; the following derived rules complete the missing breakpoints without new
tokens or horizontal scroll:
- **Tablet (768–1023, inner 672):** Step 2 Base price / Stock quantity / Discount and Step 3
  Width / Height / Depth keep three equal columns (~208px each); Weight remains a single cell;
  Description stays full width; Review cards stack full-width 672; actions are right-aligned.
- **Variations at tablet and phone (<1024):** the 220/180/400/200 desktop row is replaced by a
  bordered warm-200 radius-12 row card, padding 12. At 768–1023 it uses a two-column grid: Color and
  Size share the first row, SKU code is full-width row 2, Extra price + the 44×44 Remove icon share
  row 3. At <768 every variation row is a single column of full-width 358 fields in order Color,
  Size, SKU code, Extra price, with Remove 44×44 at the row top-right; the desktop column header is
  hidden, each field shows its own label/hint/error like the shared FieldInput, `+ Add variation` is
  full-width secondary below the rows, and Add/Remove focus order is unchanged.
- **Phone (<768, inner 358):** every form grid collapses to one column; Step 2 price/stock/discount
  and Step 3 weight/width/height/depth each span 358; the conditional fragile block spans 358;
  Review cards span 358 with label above value and variations as stacked rows; action buttons stack
  full width (Back above/save or two equal grid columns per design) with 16px gap; header subtitle
  is hidden and the compact stepper is 358×30. No horizontal page scroll at 390 or 200% zoom.
- **Comments/columns:** no supplier block exists at any breakpoint; Step 4 remains the three cards
  from the shared review component.

**Wizard stepper.** `ProductWizardStepper` is shared with the existing Edit dialog. At ≥768 it is
`ol` max-w 720, height 28, four equal items with 28×28 numbered circles, labels `Basic info`,
`Pricing & stock`, `Shipping`, `Review`, completed steps show a coral check, current step has dark
circle with white number, future steps have a bordered circle and ink-500 label. At <768 it renders
`Step N of 4` on the left and the current label right, plus a 1px warm-200 track with an ink-950
progress bar whose width is `currentStep * 25%` (height 30 total). `aria-label` is
`Product steps` for create and `Edit steps` for edit; current `li` gets `aria-current="step"`.

**Resume dialog.** `ResumeDraftDialog` is a native `<dialog>` (not `ModalDialog` shell, because it
must not close on Escape/backdrop): fixed inset-0 centered, `342px × 188px` (max-width
`calc(100vw - 32px)`), white surface, radius 24, shadow lg, scrim 40% ink-950, padding 24, title
`text-h2`, body `mt-2 text-small text-ink-500`, footer grid two equal columns with 8px gap and Quiet
Discard / Primary Resume. No X, no close button. It calls `showModal()` on mount, focuses Resume,
traps focus natively, prevents `cancel`/Escape and backdrop click from closing (only the two buttons
resolve it), and restores focus per §8.3 on resolve. It is shown over the prefilled wizard on
1920/1280/768/390; on phone it sits at y=283 within 390×754 per design frame.

**Topbar update on `/products` (decision 10A, D-9).** The implemented Phase 1 `ProductsTopbar`
renders `StockroomBrand` (mark 32×32 + wordmark `Stockroom`), H1 `Products` and subtitle
`Product directory` at **every** breakpoint (repo behavior; this supersedes the older Phase 1 spec
sentence about hidden brand/subtitle on tablet/phone — the amendment is recorded in §2). Phase 2
keeps those left-column contents always visible and adds a right-aligned `ButtonLink`
(`href="/products/new"`, Primary+Plus, `size="compact"`, 132×36, visible label and accessible name
`New product`, Plus icon `aria-hidden`) in a flex header row. Minimum header heights are 128px
desktop (≥1024), 72px tablet (768–1023), and 60px phone (<768); the left brand/H1/subtitle column
and the right action are vertically centered/aligned on the title row, with the existing 16/24/0
responsive horizontal gutters and 1024 max-width. At 390 the left column shrinks/truncates its
subtitle before the fixed 132px button; no horizontal scroll. No rail/nav/avatar/other action is
added. On `/products/new` there is no `ProductsTopbar`; the wizard header is `NewProductHeader`
(brand + H1 + subtitle, no action button). The button is a link, so keyboard activation follows Next
navigation and browser history.

**Skeleton and loading states.** `NewProductPageSkeleton` mirrors the header + 28px horizontal/30px
compact stepper + the Step 1 card layout: at ≥768 a 386px surface-card placeholder with a 86px title
field block, a 86px Brand/Category two-column row, a 134px Description block, 24px padding, and an
outside 44px action placeholder; at <768 the same field blocks stack full width with 16px padding
(matching the real phone Step 1 card height). It uses only sized divs (`Skeleton*` primitives), no
images/icons, has `aria-busy="true"` and one `sr-only` `role="status"` reading `Loading product
draft…` on the card container; placeholders are `aria-hidden="true"`. It is used for the mount
hydration wait and `src/app/products/new/loading.tsx` route fallback; its dimensions match the real
form so CLS stays below 0.05. No spinner is added. Priming never blocks typing or step navigation:
only Step 4 `Save product` is disabled while priming is fetching/failed; its label remains `Save
product` until the click-to-handoff moment, then `Saving…` until navigation.

**Component state matrix:**

| State / context | Rendering and behaviour |
|---|---|
| Storage reading (`hydrated=false`) | Header + `NewProductPageSkeleton`; no form inputs; no localStorage call during render |
| No saved draft | Blank Step 1 form, stepper current 1, actions only Continue, no prompt |
| Saved draft found | Prefilled form behind modal `ResumeDraftDialog`; autosave paused; background inert; focus trapped |
| Prompt Resume | Dialog closes; values/current step remain; autosave starts; focus first control of restored step |
| Prompt Discard | Draft cleared in Redux + localStorage; blank Step 1 reset; autosave starts; focus Product title |
| Step 1 validation error | Inline errors replace hints, `aria-invalid=true`, first invalid focused; no step change/no POST |
| Step 2 variations empty | Heading, hint, column header and Add variation button visible; no rows; Continue may pass if price/stock valid |
| Step 2 variation error | SKU invalid or duplicate message on that row's SKU hint line; row pitch 100; focus first invalid; values kept |
| Step 3 fragile off | Conditional block absent; no conditional values in request |
| Step 3 fragile on | Panel/checkbox/notes visible; mandatory messages; unchecking clears errors and hides |
| Step 4 Review | Three cards, values, Edit ghost buttons, Back + Save product; Edit jumps without validation/loss |
| Priming fetching or failed | Step 4 `Save product` disabled (label `Save product`); Continue/Back/Review/Edit remain enabled; error shows inline `Couldn't load the directory. Try again.` + Secondary `Retry`; no POST/queue/navigation/draft clear |
| Create pending in directory | New row shows Neutral `Saving…` badge; Edit/Delete disabled; no refetch |
| Create success | Row enabled with availability badge; toast `Product created` 4s; draft cleared; no refetch |
| Create failure | Row removed, total/range restored; toast `Couldn't create product` 8s with Retry; draft remains |
| Local edit/delete success/failure | Same Phase 1 optimistic badge/toast/rollback copy; no HTTP for session product |
| API-origin edit/delete | Phase 1 rendering/network/errors identical; shared wizard and SKU rule only |
| Direct URL `/products/new` | Header/wizard loads; priming query runs; draft prompt if stored; works without `/products` visit |
| Unauthenticated / unauthorized | Not applicable: no auth or roles exist (Phase 1 §3) |
| Corrupt/old draft storage | Key removed silently; blank Step 1; no prompt; no error UI |
| Storage write failure | Form keeps values in Redux; no blocking UI; refresh restore unavailable; no exception escapes |
| Parent route render error | Existing `src/app/products/error.tsx` boundary shows its Phase 1 panel; not used for API request failures |

**Exact new/changed copy:**

| Context | Copy |
|---|---|
| Wizard H1 | `New product` |
| Wizard subtitle (≥768) | `Draft saves automatically. Leave and come back any time.` |
| Resume dialog title | `Resume saved product draft?` |
| Resume dialog body | `You have an unfinished draft for {draft title}. Continue where you left off?` (`Untitled product` when blank) |
| Resume dialog buttons | Quiet `Discard`, Primary `Resume` |
| Save button (create) | `Save product`; handoff `Saving…` only from click to navigation; edit mode remains `Save changes` |
| Review headings | `1 - Basic information`, `2 - Pricing & variations`, `3 - Shipping & supplier` (owner 14 keeps Edit wording; no supplier inputs) |
| Review edit buttons | visible label `Edit`; accessible name `Edit basic information`, `Edit pricing and variations`, `Edit shipping` |
| Variations hint/errors | Existing Phase 1 strings, including `One row per variation. SKU format: SKU-XXX-0000, duplicate codes are rejected.`, `Use SKU-XXX-0000`, `Duplicate SKU code` |
| Create success toast | Title `Product created`, body `{title} added to the directory.`, no action, 4 s |
| Priming failure inline | `Couldn't load the directory. Try again.`; Secondary `Retry`; Save disabled |
| Create error toast | Title `Couldn't create product`, body `Your draft is still saved in this tab. Try again.`, action `Retry`, 8 s |
| Local edit/delete toasts | Phase 1 copy unchanged: `Product updated` / `{title} - {price}`; `Couldn't update product` / `Rolled back to the previous values.`; `Product deleted` / `{title} removed from the directory.`; `Couldn't delete product` / `Rolled back to the previous list.`; Retry where Phase 1 has it |
| Topbar action | `New product` (ButtonLink, compact 132×36) |

### 8.5 Accessibility requirements

These apply to create and shared edit; RTL keyboard tests and Playwright axe in Phase 2 enforce them
with only the Phase 1 C1B contrast exception. No new contrast pair is introduced.

- **Landmarks and headings.** `/products/new` has one `<main>`; header `<header>` contains brand and
  H1 `New product`; `<h2>` not used for the wizard title unless screen-reader hierarchy requires it;
  step card fields use explicit `<label>` associations, hints/errors connected with
  `aria-describedby`, invalid inputs `aria-invalid="true"`; fieldset/legend semantics for Variations
  group and conditional handling block; the native `<dialog>` has `aria-labelledby` and
  `aria-describedby` pointing to its title/body.
- **Keyboard path.** Topbar `New product` is a real link (Enter activates, visible focus ring).
  Wizard: Tab reaches every field, Category trigger opens with Enter/Space, Up/Down/Home/End
  navigates options, Enter selects, Escape closes the menu and returns focus; Continue/Back/Edit
  actions are buttons; Add variation adds a row and moves focus to its Color field; Remove variation
  is an icon button with accessible name `Remove variation <n>`; validation failure moves focus to
  the first invalid control; Review Edit buttons have distinct names and jump to the step; Save
  product is reachable last. Resume dialog focus trap: initial focus `Resume`, Tab cycles only
  Discard/Resume, Escape/backdrop do nothing, Resume focus returns to the restored step's first
  control, Discard focus returns to Product title. No keyboard trap exists outside the open dialog.
- **Labels and errors.** Every icon-only button has an accessible name; decorative icons
  `aria-hidden="true"`; `Field*` components already render `label` + hint/error; error copy is
  announced via focus + `aria-describedby`; Toast uses `role="alert"` for errors / `role="status"`
  for success; Saving badges include visually hidden `Saving…` semantics from Phase 1.
- **Resume dialog specifics.** `aria-modal` by native `showModal()`; background made inert by native
  dialog; initial focus Resume; no X; `Discard` is not styled as destructive (Quiet) and only clears
  the browser draft; `Resume` is Primary. Body names the draft title as plain text and is escaped by
  React. The dialog has no auto-dismiss and cannot be dismissed by Escape/backdrop. If the draft title
  is blank, body uses `Untitled product`.
- **Stepper and live state.** Stepper is `<ol aria-label="Product steps / Edit steps">`; current item
  has `aria-current="step"`, completed items show check icon `aria-hidden`. No live region announces
  every keystroke; validation error focus is the announcement. Create pending does not steal focus
  from the directory after navigation; the created row is in the DOM before the toast; success/error
  toasts are queued via the single Phase 1 FIFO queue and pause on hover/focus-within.
- **Route-change focus.** Navigating from `/products` to `/products/new` moves focus to the H1
  `New product` once hydration completes and no Resume dialog is open (the Resume dialog takes
  initial focus on Resume when present; if the wizard is entered with a focused link, the target
  heading temporarily receives `tabIndex=-1`). After create navigation to `/products?page=1`, focus
  moves to the optimistic row's Edit button once it becomes enabled (or the `Products` H1 while the
  row is pending/disabled); on create rollback focus stays on `Products` H1 while the error toast
  announces the failure. Focus never falls to `body` after these route transitions; plain
  back/refresh keeps browser default focus behavior.
- **Reduced motion and zoom.** Skeleton/HTML animations honor existing `motion-reduce` classes and
  the global reduced-motion reset in `globals.css`; no new animation is required. At 200% zoom at
  390px the wizard has no horizontal page scroll; fields stack, actions stack, the stepper switches
  to compact, and the dialog remains `max-width: calc(100vw - 32px)`.
- **Touch targets.** All primary/secondary wizard buttons are ≥44px regular; compact Topbar link is
  132×36 per design D-9 (design exception for the header action, recorded in §13); form inputs are
  44px; remove icon target is 44×44 even when glyph is 16px; menu/drawer targets follow Phase 1 §8.7.
  No action overlaps a neighbouring hit area.

### 8.6 Field validation and request mapping

The shared schema is one source for Create and Edit. It is the concatenation of `basicInfoSchema`,
`pricingStockSchema` and `shippingSchema` from `src/lib/product-wizard-schema.ts`; the step triggers
and manual focus logic match Phase 1 §8.6. Owner 3A changes only the SKU pattern to
`/^SKU-[A-Z]{3}-[0-9]{4}$/` (and existing tests/hints/examples to use 3-letter examples such as
`SKU-RED-1001`). Owner decision 18A aligns validation to the Feature 2 requirement only: no
brand/description/shipping-notes maximum lengths, no price/discount decimal caps, variation
Color/Size optional, and no Extra price validation; the messages below reflect that amendment.
Empty required inputs fail with the exact messages below; fields preserve entered values after every
error.

**Step 1 — Basic info.** At 1024px dialog/form card width the inner width is 976px: Product title is
full width; Brand and Category are two 476px columns; Description is a full-width textarea.

| Field | Control | Label / hint | Rules and error messages |
|---|---|---|---|
| Product title | text input | `Product title`; hint `3–100 characters` | Trimmed, required, 3–100 chars. `Title is required`; `Title must be at least 3 characters`; `Title must be at most 100 characters` |
| Brand | text input | `Brand` | Trimmed, required string. `Brand is required` |
| Category | searchable select using `getCategories` | `Category`; placeholder `Select a category` | Required slug from `GET /products/categories`, no All categories. `Select a category`. Categories loading → menu loading rows; categories error → inline `Couldn't load categories` + Retry, select disabled; no submit without a slug |
| Description | textarea | `Description`; hint `Minimum 20 characters` | Trimmed, required, min 20 chars. `Description is required`; `Description must be at least 20 characters` |

**Step 2 — Pricing & stock and Variations.** Base price, Stock quantity and Discount sit in three
equal 309px columns; Variations is below in the same card.

| Field | Control | Label / hint | Rules and error messages |
|---|---|---|---|
| Base price | numeric input `inputMode="decimal"` with `$` prefix | `Base price`; hint `Required, greater than 0` | Required number > 0. `Price must be greater than 0` |
| Stock quantity | numeric input `inputMode="numeric"` | `Stock quantity`; hint `Whole number, 0 or more` | Required whole number ≥ 0. `Stock quantity must be a whole number, 0 or more` |
| Discount (%) | optional numeric input `inputMode="decimal"` | `Discount (%)`; hint `Optional, 0–99` | Blank → 0 in request. Else number 0–99. `Discount must be between 0 and 99` |
| Variations | `useFieldArray` rows: Color, Size, SKU code, Extra price, Remove icon button; Add variation button | Heading `Variations`; hint `One row per variation. SKU format: SKU-XXX-0000, duplicate codes are rejected.`; column heads `COLOR`, `SIZE`, `SKU CODE`, `EXTRA PRICE`; button `+ Add variation` | Array may be empty. Each row: Color optional trimmed string; Size optional trimmed string; SKU required trimmed and matching `^SKU-[A-Z]{3}-[0-9]{4}$` (`Use SKU-XXX-0000` when empty/malformed; example valid `SKU-RED-1001`, invalid `SKU-GR-1003`); duplicate trimmed, case-insensitive SKU across rows attaches `Duplicate SKU code` to the later row via custom Yup test; Extra price optional trimmed string (no validation; blank defaults to 0). Add appends blank row and focuses Color; Remove deletes only that row; no reorder |

**Step 3 — Shipping.** Weight alone in one 309px cell; Width, Height and Depth in a three-column row;
the fragile checkbox is full width; conditional fields exist only when fragile is checked.

| Field | Control | Label / hint | Rules and error messages |
|---|---|---|---|
| Weight (kg) | numeric input | `Weight (kg)`; hint `Required, greater than 0` | Required number > 0. `Weight must be greater than 0` |
| Width (cm) | numeric input | `Width (cm)`; hint `Required, greater than 0` | Required number > 0. `Width must be greater than 0` |
| Height (cm) | numeric input | `Height (cm)`; hint `Required, greater than 0` | Required number > 0. `Height must be greater than 0` |
| Depth (cm) | numeric input | `Depth (cm)`; hint `Required, greater than 0` | Required number > 0. `Depth must be greater than 0` |
| Requires special fragile handling | checkbox | `Requires special fragile handling`; hint `Hazardous declaration and shipping notes become mandatory` | Boolean, default false. Checking reveals conditional block; unchecking hides it, clears conditional errors, preserves its values in form state, and omits both keys from requests |
| Hazardous material disclaimer | checkbox, rendered only when fragile is checked | `Hazardous material disclaimer`; hint `Required when special handling is on`; panel caption `SPECIAL HANDLING · REQUIRED BECAUSE FRAGILE IS CHECKED` | When fragile is true, must be checked (`Hazardous material disclaimer must be checked`). When false, hidden from DOM, optional in schema, and omitted from requests/payloads; the form value remains a boolean key |
| Special shipping notes | textarea, rendered only when fragile is checked | `Special shipping notes`; hint `Minimum 10 characters` | When fragile is true, required trimmed min 10 chars (`Shipping notes are required`; `Shipping notes must be at least 10 characters`). When false, hidden from DOM, optional in schema, omitted from requests/payloads, and retained as a string key in form values |

`yup.when("requiresSpecialHandling", …)` makes the last two fields mandatory only when
`requiresSpecialHandling` is true. On uncheck, `clearErrors` runs for both conditional fields; the
next PUT/create request omits both keys. `toCreateProductRequest` maps trimmed strings to numbers,
copies variations, and includes `hazardousMaterialDisclaimer: true` plus trimmed
`specialShippingNotes` only when fragile is true.

**Step 4 — Review and submit actions.** Review cards and Edit buttons are specified in §8.4. Create
actions per step: Step 1 `Continue` only; Step 2 `Back` + `Continue`; Step 3 `Back` + `Review`;
Step 4 `Back` + `Save product`. Edit mode keeps its existing Phase 1 actions: Step 1 `Cancel` +
`Continue`; Step 2 `Back` + `Continue`; Step 3 `Back` + `Review`; Step 4 `Back` + `Save changes`
(and Escape/X/Cancel close with no draft as Phase 1 §4.6). Only `Save product` is disabled while
priming is not successful or while `pendingCreate` exists; Continue/Back/Review/Edit stay enabled.
The Save label becomes `Saving…` only during the click-to-navigation handoff. No Cancel exists on
any create step.

### 8.7 Web Vitals, performance and bundle discipline

Primary metric this phase is allowed to move: **CLS** on `/products/new` and residual CLS on
`/products` after the Topbar action. Targets: CLS under `0.05` (hard ceiling `0.1`), LCP under
`2.0s` (hard ceiling `2.5s`), INP under `150ms` (hard ceiling `200ms`), and new-route first-load JS
under `200KB` gzip (hard ceiling `250KB` gzip). Phase 1 budgets remain in force for `/products` and
are not regressed.

| Metric | Target | Ceiling | How Phase 2 meets it |
|---|---|---|---|
| CLS | < 0.05 | 0.1 | `NewProductPageSkeleton` uses the same header/stepper/card/field dimensions as the real form (386px card ≥768 with 86/86/134px field blocks and 24px padding; stacked phone heights); Resume dialog is fixed 342×188; Topbar New product button uses fixed compact dimensions and no layout shift; no images on the wizard |
| LCP | < 2.0s | 2.5s | `NewProductHeader` H1 `New product` renders immediately in the server shell; skeletons have no images; Inter uses existing `next/font` `display: "swap"` |
| INP | < 150ms | 200ms | RHF uncontrolled inputs with a single Yup schema; no keystroke debounce; synchronous `localStorage` writes only on committed value/step changes (small JSON); `useFieldArray` local re-renders; no analytics or heavy libs |
| Route first-load JS | < 200KB gzip | 250KB gzip | Reuses RHF, Yup, Redux Toolkit and RTK Query already shipped to `/products`; shared chunks; no new dependency, icon or component library; localStorage native |
| Memory / storage | one draft | browser quota | Draft JSON contains only the 15 form fields + step + timestamp/version; storage write exceptions caught; cache retains session product only while the page lives |

The wizard has no image requests and no additional font request. It primes one `GET /products?limit=12&skip=0`
only when the cache lacks that entry; `/products` still makes no extra request. `localStorage` writes
occur only in the route hook on value/step change, not on every render; the `resume prompt` modal and
Toast use existing CSS animations with `motion-reduce` fallbacks. Verify Lighthouse mobile at
390×844 and desktop 1280×800 for `/products/new` and `/products`, route JS with the existing build
stats check, and browser Performance/CLS traces with the Resume prompt open and after create
navigation.

## 9. Cross-cutting

### 9.1 Dependencies, secrets and configuration

- **New dependencies:** none. Existing `react-hook-form` + `@hookform/resolvers` + `yup`,
  `@reduxjs/toolkit`/`react-redux`, `next`, Tailwind and testing stack cover everything;
  `localStorage` is a Web API. No UUID, date, storage, toast, drawer or form library is added.
- **Secrets/configuration:** no secrets. `PRODUCT_DRAFT_STORAGE_KEY = "stockroom.product-draft.v1"`,
  `PRODUCT_DRAFT_SCHEMA_VERSION = 1`, `SESSION_PRODUCT_SKU_PATTERN = /^[A-Z]{3}-[A-Z]{3}-[A-Z]{3}-[0-9]{3}$/`
  and the variation `SKU_PATTERN` live in `src/constants/inventory.ts`; `API_BASE_URL` remains
  `https://dummyjson.com`. No new env
  var, cookie, header, proxy rule or CSP directive is added; existing CSP/nonce/HSTS/nosniff/
  Referrer-Policy stay from Phase 1 §9.3.
- **Package scripts / gates:** unchanged (`npm run verify` chains lint, typecheck, format:check,
  test, build, verify:security); `AGENTS.md` is updated with the Phase 2 localStorage exception,
  3-letter SKU rule, shared folder paths and superseded Phase 1 scope notes. No new runtime script.

### 9.2 PII, storage and privacy

- Draft content is operator-entered product data: title, brand, category, description, price,
  stock, discount, variations (color, size, synthetic SKU, extra price), weight, dimensions,
  fragile/hazardous flags, and special shipping notes. It may incidentally contain personal data in
  free-text description/notes; classify the draft as **internal business data, PII-possible**.
- Draft is stored in the browser's same-origin `localStorage` under one key so the same browser
  profile can resume after refresh/close; it is not encrypted, not synced, not shared across
  devices, and visible to anyone using that browser profile (no auth). This is an explicit owner
  decision **4A** and the only Phase 2 persistence.
- Draft values are never logged to console, analytics, RUM or error reporting; not placed in URLs,
  cookies, `sessionStorage`, IndexedDB or server requests except the explicit validated
  `POST /products/add` payload after Save. Toast copy names only the product title in plain text;
  the DOM/draft prompt escapes it. The draft key is removed on Discard, on blank defaults at Step 1,
  on successful create, and on corrupt/old-version read; an abandoned draft stays until then (no
  expiry by owner 4A).
- API responses still pass through Phase 1 `transformResponse` stripping reviews/reviewer PII; the
  create response has no review fields and is ignored for state. No third-party scripts, fonts,
  analytics or storage keys are added.

### 9.3 Rate limits, retries and failure behavior

- Reads: `/products/new` priming `GET /products?limit=12&skip=0` at most once per mount if not
  cached (RTK dedupe); categories query at most once per session (Phase 1 cache). Reads are never
  simulated. Priming failure never blocks filling or navigation but blocks Save with inline Retry and is never auto-retried.
- Writes: `POST /products/add` at most one in-flight request per page session; Save disabled while
  pending/priming; Toast Retry is manual-only, one request per click, disabled while pending; no
  automatic retries or polling. Failed create keeps the draft and rolls back the optimistic row;
  failed local edit/delete rolls back and offers Retry with no network. The 20% simulated-failure
  draw happens before each create/local-edit/local-delete attempt including Retry; reads and
  priming are never simulated.
- Session-created Edit/Delete make zero HTTP requests (owner 12A) because `PUT`/`DELETE
  /products/195` are 404; API-origin Edit/Delete keep the Phase 1 one-PUT/one-DELETE contract.
- Double submit is blocked by disabled Save, one `pendingCreate`, and a per-local-id attempt guard;
  two rapid Retry clicks produce one request. Toast queue is the existing single active FIFO queue
  (Phase 1 §4/§8); a create Toast queues behind an active update/delete Toast rather than replacing
  its Retry.

### 9.4 Observability and failure reporting

- No analytics, RUM, Sentry or new logs. Existing dev-only `console.error` policy for unexpected
  errors continues; draft values, titles, notes and storage payloads are never included in logs.
- User-visible failures are the existing Phase 1 surfaces: inline Yup messages + focus for form
  validation; list error panel for reads (Phase 1); Toast with Retry for create failure;
  phase-1 edit/delete Toast copy for local failure; existing `src/app/products/error.tsx` boundary
  for render errors only. Storage exceptions are swallowed without user-facing errors to avoid a
  dead-end wizard; the operator can still fill and save (refresh restore unavailable).
- Test/observability hooks: `window.localStorage` key can be inspected; MSW counts POST/PUT/DELETE
  requests to prove no network for local-only operations; no production counters are required.

### 9.5 Performance budget

The budgets are exactly §8.7: CLS target 0.05 / ceiling 0.1, LCP 2.0s / 2.5s, INP 150ms / 200ms,
new-route first-load JS 200KB / 250KB gzip; `/products` keeps Phase 1 budgets (JS target 170KB /
ceiling 250KB gzip after the Topbar button update). localStorage payload is one small JSON object
per change; the draft hook compares field values in memory and does not serialize on unrelated
renders. No network waterfall or additional list request is added to `/products`; the only new
request is the priming `GET /products?limit=12&skip=0` on `/products/new` when its cache entry is
absent.

## 10. Acceptance criteria

Verification uses Vitest, RTL and MSW unless another method is named. Every criterion is pass/fail.

1. **Toolchain and repository consistency.** `npm ci` then `npm run verify` passes (lint,
   typecheck, format:check, unit/integration tests, build, verify:security). Every promoted shared
   module exists once at its `src/components`, `src/hooks`, `src/lib` or `src/store` path, old
   route-private copies are deleted, all imports resolve with no route-private ESLint violation,
   and `AGENTS.md` records the Phase 2 localStorage/SKU/Topbar scope amendments.
2. **Route shell.** `GET /products/new` returns 200 with title `New product`; the server page renders
   the client wizard shell with one `<main>`, `NewProductHeader` (brand mark 32×32, wordmark
   `Stockroom`, H1 `New product`, subtitle visible ≥768), no `ProductsTopbar`, no Cancel/X action
   and no auth gate. `src/app/products/new/loading.tsx` renders the skeleton without images/icons
   and with one `sr-only` status.
3. **Topbar New product action.** On `/products` at 1920, 1280, 768 and 390 the Topbar renders a
   link with accessible name `New product`, href `/products/new`, visible label `New product`, Plus
   icon `aria-hidden`, Primary style and compact 132×36 dimensions. Enter activates navigation via
   the link; focus ring is visible; no other page-level action exists. The header height/alignment
   matches D-9 (§8.4) and `/products` Phase 1 layout tests still pass after updating the button.
4. **Wizard structure and fresh defaults.** `/products/new` with no stored draft renders Step 1 with
   H1/subtitle, stepper labels Basic info / Pricing & stock / Shipping / Review (compact
   `Step 1 of 4` + label at <768), Step 1 fields Product title, Brand, Category, Description with
   exact labels/hints, only a Continue action, no Cancel/Back/X, and defaults `title=""`, blank
   brand/category/description/price/stock/discount, `variations=[]`, fragile and hazardous unchecked,
   notes empty, current step 1. No draft exists and no prompt opens. A `<main>` and one form exist.
5. **Step 1 validation.** Continue with title `Al`, blank brand, no category and description
   `Too short.` shows `Title must be at least 3 characters`, `Brand is required`,
   `Select a category` and `Description must be at least 20 characters` inline, sets
   `aria-invalid=true`/`aria-describedby`, focuses the first invalid control in title → brand →
   category → description order, stays on Step 1, sends zero API requests and saves no queue. Back
   does not exist; valid values advance to Step 2. Title 101 chars fails and description 20 chars
   passes; brand longer than 60 chars and description longer than 2000 chars are accepted per
   owner validation decision 18A.
6. **Step 2 pricing, stock and variations.** Step 2 accepts price `19.99`, stock `0`, blank
   discount (maps to 0) and zero variations; accepts price `12.345` and discount `1.234` per owner
   validation decision 18A; rejects price `0`, stock `1.5`, stock `-1` and discount `100` with the
   exact §8.6 messages. `+ Add variation` appends a row and focuses Color; Remove deletes only that
   row; rows are reorder-free. A row with valid `SKU-RED-1001`, blank Color/Size and negative Extra
   price is accepted; `SKU-GR-1003` and `sku-red-1001` fail with `Use SKU-XXX-0000`; a second
   `sku-red-1001` row fails with `Duplicate SKU code` on the later row; the invalid/duplicate row's
   SKU hint carries the message and row pitch is 100; first invalid control focus order is price →
   stock → discount → variation SKU. Back preserves all values without validating. The same
   3-letter rule rejects `SKU-GR-1003` in the shared Edit form/tests and accepts `SKU-RED-1001`.
7. **Step 3 conditional rules.** Weight/Width/Height/Depth each require a number > 0 and show the
   exact messages; Back preserves values. With fragile unchecked, Hazardous material disclaimer and
   Special shipping notes are absent from the DOM, still present as keys in `ProductWizardFormValues`
   (`false`/`""` or previously entered values), and omitted from the request mapping; unchecking
   clears their errors and does not erase their stored values.
   Checking fragile reveals the warm-50 panel with caption `SPECIAL HANDLING · REQUIRED BECAUSE
   FRAGILE IS CHECKED`; Review without checking hazardous shows
   `Hazardous material disclaimer must be checked`; notes `Fragile.` shows
   `Shipping notes must be at least 10 characters`; notes longer than 1000 chars are accepted per
   owner validation decision 18A; focusing first invalid stops the step. Fixing
   both advances to Review; unchecking fragile hides both, clears their errors, and omits them again.
8. **Review and navigation.** Step 4 renders three cards with headings `1 - Basic information`,
   `2 - Pricing & variations`, `3 - Shipping & supplier` (owner 14; no supplier inputs anywhere),
   entered values/category display name, variations list or `No variations`, and Edit buttons with
   accessible names `Edit basic information`, `Edit pricing and variations`, `Edit shipping`.
   Clicking each Edit jumps to its step with all values/variations/conditional fields preserved and
   no validation; Back returns to Step 3 keeping values. Actions are Back and Save product;
   Edit mode still shows its Phase 1 `Save changes`/Cancel behavior. The shared wizard makes Create
   and Edit use the same stepper/fields/review.
9. **Whole-form save validation.** On Step 4 with any earlier invalid field (e.g., category cleared
   via state or Step 2 SKU error triggered after jumping back), Save product jumps to the first
   invalid step, renders its errors, focuses its first invalid field, sends zero POSTs, queues
   nothing, keeps values and does not clear the draft. With all valid it proceeds to AC14.
10. **Draft autosave and shape.** After the first non-default edit, each field change and each step
    change synchronously writes `localStorage["stockroom.product-draft.v1"]` and dispatches the
    `draft` slice with JSON `{ schemaVersion: 1, values, currentStep, savedAt }`; all 15 form fields
    including variations/conditional values are present. Returning the form exactly to
    `EMPTY_PRODUCT_FORM_VALUES` at Step 1 removes the key/draft instead of saving. Autosave is paused
    while the Resume dialog is open; storage writes are synchronous (no debounce); a malformed
    draft, wrong schemaVersion or structural failure removes the key and behaves as no draft; a
    throwing `localStorage` (quota/private) does not throw out of the hook or block editing.
11. **Resume dialog appearance and modal behavior.** Opening `/products/new` with a valid stored
    draft renders `ResumeDraftDialog` (native `dialog`, 342×188, radius 24, 40% scrim, centred) with
    title `Resume saved product draft?`, body `You have an unfinished draft for <draft title>.
    Continue where you left off?` (or `Untitled product` when blank), Quiet `Discard` and Primary
    `Resume`, no X. Initial focus is Resume; Tab cycles only within the dialog; Escape and backdrop
    clicks do not close it; the prefilled restored form is behind the scrim. The dialog stays open
    until Resume or Discard is clicked; no POST runs while it is open.
12. **Resume / Discard behavior.** Resume closes the dialog, keeps all values/variations/step from
    the stored draft, starts autosave and focuses the first control of the restored step (for Step
    4 the first Edit button). Discard clears Redux draft and localStorage key, resets the form to
    blank defaults at Step 1, closes the dialog and focuses Product title; no POST runs; reloading
    `/products/new` afterwards shows no prompt. Opening with no stored draft shows no prompt.
13. **Refresh, close and back persistence.** Type values in Step 1, advance to Step 2 and add a
    variation, refresh `/products/new`: the dialog appears and Resume restores the values and Step 2
    including variations; closing the tab and reopening `/products/new` restores the same; leaving
    via browser Back to `/products` and returning to `/products/new` shows the prompt and restores;
    autosave captures step changes (Review Edit/Back) as well as field changes. Parallel tabs are not
    live synced; the last write to the key wins. Corrupt JSON or `schemaVersion: 2` never crashes and
    never prompts. No storage paths use sessionStorage, IndexedDB or cookies.
14. **Priming and optimistic create navigation.** With cache absent, mounting `/products/new`
    issues one `GET /products?limit=12&skip=0` (only if cache is missing) and with a cache hit no
    priming request runs. While priming is fetching, Step 4 Save is disabled with label
    `Save product` (no `Saving…`); Continue/Back/Review/Edit remain enabled. A priming error shows
    inline `Couldn't load the directory. Try again.` + `Retry` and blocks POST/queue/navigation/draft
    clear; a successful Retry enables Save. Clicking Save after priming success navigates to
    `/products?page=1`; the synthesized product appears at the top of the default first
    page/card/phone list with all created values and Neutral `Saving…` badge; Edit and Delete
    controls are disabled while pending. Exactly one `POST /products/add` runs; no extra
    GET/refetch/invalidation runs after it; range reads `1–12 of 195` while the row is present.
    Save from a direct `/products/new` URL produces the same result (13A).
15. **Create request and session identity.** The POST JSON equals the validated `CreateProductRequest`
    in §5.2: trimmed title/brand/category/description, numeric price/stock/discount, variations
    array (or `[]`), weight, dimensions, requiresSpecialHandling, and hazardous true + trimmed notes
    only when fragile is on; both conditional keys absent when off; no `sku`/`rating`/thumbnail/
    `isSessionLocal` fields. Variations send `SKU-RED-1001` etc; the 3-letter SKU rule applies.
    Any HTTP 2xx response (including the documented 201 partial body and id 195, or an empty/non-JSON
    body) is accepted as `{ ok: true }`; the app ignores all response fields for identity. Consecutive fresh creates allocate local ids `-1`, `-2` and DummyJSON-style
    product SKUs via `buildProductSku` (`CAT-BRD-TITLE-NNN`; e.g. category `home-decoration`, brand
    `Lume`, title `Desk lamp` → `HOM-LUM-DES-001`, second `HOM-LUM-DES-002`); saved row/edit header
    shows the allocated SKU, rating 0, empty thumbnail, availability mapped from stock (0 Out /
    1–12 Low / ≥13 In), `isSessionLocal: true`.
16. **Create success.** On 201 the optimistic row stays, badge resolves to the stock-derived status,
    Edit/Delete become enabled, `completeCreate` clears the draft/pending and sets
    `sessionLocalCreated: true` + localStorage clear removes the draft, and a 4 s success Toast
    (role status, no action) shows `Product created` / `<title> added to the directory.` No refetch
    or invalidation runs; the row remains editable in the same session and appears in
    search/category/sort per §4.6/AC21; a full reload shows the original 194 products and no draft
    prompt on `/products/new`.
17. **Create failure and Retry.** With `Math.random` at `0.1` (simulated) or an MSW 500/network
    error, zero HTTP request is sent for the simulated draw (one failing request for 500/network);
    the optimistic row disappears, total/range revert to 194/`1–12 of 194`, pending clears, the draft
    remains in Redux and localStorage, and the 8 s error Toast (role alert) shows
    `Couldn't create product` / `Your draft is still saved in this tab. Try again.` with `Retry`. Retry disables
    itself, re-inserts the same local row, sends one new POST with the same request and a fresh 20%
    draw; success shows the success Toast and clears draft; a second failure repeats rollback/toast.
    `Save product` is disabled while pending and a second queue payload is a no-op; Retry while
    pending cannot double-send.
18. **Edit from created product pre-fill.** Clicking pencil on a session-created row opens the
    Edit product dialog/sheet with all created properties pre-filled: title, brand, category,
    description, base price, stock, discount, every variation row, weight/width/height/depth,
    fragile state, and when checked hazardous and notes. Header shows the synthesized
    `CAT-BRD-TITLE-NNN` SKU (`<sku> - <category> - step N of 4`, e.g.
    `HOM-LUM-DES-001 - Home Decoration - step 1 of 4`); no draft prompt/autosave exists in Edit;
    shared variation SKU `SKU-XXX-0000` validation applies; every value edits under the Phase 1
    share/step rules.
19. **Session-created Edit is local-only.** Saving an edit to a session product applies optimistic
    values to cached rows and pending `Saving…`; **no PUT request** is sent (MSW request count 0).
    With `Math.random` < 0.2 the optimistic change rolls back and Toast shows `Couldn't update
    product` / `Rolled back to the previous values.` + Retry; Retry repeats the local attempt with
    a fresh draw and no request; with > 0.2 success keeps values, preserving `isSessionLocal: true`
    so a second Edit and Delete also stay local; success Toast `Product updated` / `<title> -
    <price>`; no refetch. Edited values are reflected on reopening Edit (e.g., changed variation
    and notes). In search/category/sort views the overlay updates the edited values immediately
    with zero GET/PUT; changing category filters the row out/in per the active category view.
20. **Session-created Delete is local-only.** Trash on a session-created row shows the Phase 1
    `Delete product?` dialog; Cancel/Escape sends no mutation/delete; confirm optimistically removes
    the row and decrements cached total/range. With `Math.random` < 0.2 no DELETE request runs,
    `patch.undo()` restores the row/range and error Toast `Couldn't delete product` / `Rolled back
    to the previous list.` + Retry; Retry with > 0.2 removes locally and shows `Product deleted` /
    `<title> removed from the directory.`; zero DELETE requests in every branch; actions disabled
    while pending; page clamp follows Phase 1 if needed. In search/category/sort views the overlay
    removes/restores the row immediately with zero GET/DELETE, and deleting the last session row
    keeps `sessionLocalCreated` true so no refetch occurs. Reload removes session rows.
21. **Repeated creates, no collision and session overlay.** Creating two products in one page session
    produces rows with ids `-1`/`-2` and DummyJSON-style SKUs `CAT-BRD-TITLE-001`/`...-002` via
    `buildProductSku` (§6.1), both visible on the default page and individually editable/deletable
    with no row collision; each create after success starts a blank Step 1 with no prompt and no
    draft; fixed DummyJSON id 195 never appears as a row key. A failed create leaves the draft prompt
    on return; Retry from the Toast and re-opening/resuming the draft stay a single pending handoff.
    While `sessionLocalCreated` is true, search/category/sort views request the full matching server
    list (`limit: 0`, no skip) via `toFullListPlan`, overlay matching session-created rows (title
    substring, category membership, shared sort comparator, combined total/range/pagination) and
    local edit/delete updates the overlay with zero GET/PUT/DELETE; default unfiltered page 1 keeps
    its cached paged path (no extra GET after create). Moving to default page 2+ still uses Phase 1
    server `skip=(page-1)*12` and does not include session rows; reload returns 194 API rows and
    clears the flag.
22. **Phase 1 regression guard.** `/products` browse, search debounce, category, sort, pagination,
    three-way sync (C3C), skeleton/pager rules, API-product Edit/Delete with simulated failures and
    rollback/toasts, accessibility and security tests still pass after shared refactor. API-origin
    Edit uses shared wizard with the same Phase 1 copy/behavior, still sends PUT/DELETE with the
    20% draw, and its Edit dialog never opens the draft prompt or writes localStorage. The only
    accepted changes are the 3-letter variation SKU rule, DummyJSON-style session product SKUs,
    session overlay for search/category/sort, shared file paths, Topbar action and `isSessionLocal`
    preservation.
23. **Accessibility.** Playwright axe on `/products/new` (Step 1, validation errors, Step 2 with
    variations, Step 3 fragile on, Step 4 Review, Resume dialog open) and `/products` reports zero
    serious/critical violations except the Phase 1 C1B contrast exception. The keyboard-only pass
    completes: Topbar New product → Step 1 → errors/fix → Step 2 add/remove variation → Step 3
    fragile conditional → Review → Edit buttons → Save product → Resume dialog Resume and Discard →
    directory Edit/Delete of created product. All labels/errors are associated
    (`aria-invalid`/`aria-describedby`), first-invalid focus works, dialog focus trap/initial focus/
    Escape-no-op/backdrop-no-op work, focus restoration works, icon buttons have names, decorative
    icons are hidden, reduced-motion classes are present, and 200% zoom at 390 has no horizontal page
    scroll.
24. **Visual and responsive fidelity.** Screenshots at 390, 768, 1280 and 1920 match the Feature 2
    design frames (header/brand/H1/subtitle, stepper 28/30px, card 976 inner / 672 tablet / 358
    phone, 86px field pitch, fields 476/309, variations 220/180/400/200 at desktop, action placement
    right at ≥768/stacked full-width at 390, Review cards and phone stacked rows, Dialog/Resume
    342×188). `/products` Topbar matches the updated D-9 action placement/size at all four widths.
    No raw hex or new colour tokens are introduced; all Phase 1 primitives/tokens reused.
25. **Privacy and security.** `localStorage` contains only `stockroom.product-draft.v1` during a
    draft and no other new keys; draft values/titles/notes do not appear in console logs, URLs or
    analytics; no cookie/sessionStorage/IndexedDB writes; `POST /products/add` carries only the
    validated request fields; CSP/security headers are unchanged; create response fields/reviews are
    not stored; `eslint.config.js` sets `@typescript-eslint/no-explicit-any` and
    `@typescript-eslint/no-non-null-assertion` to `error` (changed in task 1), and `npm run lint`
    (run by `npm run verify`) reports zero errors for those two rules across the repo.
26. **Performance and bundle.** Lighthouse/CLS checks at 390×844 and 1280×800 show `/products/new`
    CLS <0.05 target (ceiling 0.1), LCP <2.0s target (2.5s ceiling), INP <150ms target (200ms), and
    route first-load JS <200KB gzip target (250KB ceiling); `/products` stays within its Phase 1 JS
    budget; no new dependency is added; no image/font request occurs on `/products/new`; skeleton
    and form boxes match (no layout shift when hydration or Resume dialog opens).
27. **Boundaries and error recovery.** A render error on `/products/new` is caught by the existing
    `src/app/products/error.tsx` panel with working Try again and focus; create HTTP/network failures
    never reach the error boundary; a priming failure never blocks filling/navigating Steps 1–4
    but keeps Save disabled and shows inline Retry, and never sends POST or clears draft; a
    corrupt/old draft never throws; navigating directly to `/products/new` and back/forward does
    not lose committed values or create a navigation loop.

## 11. Test plan

Unit tests (Vitest; colocated with the modules):

- **Schema/defaults (`product-wizard-schema.test.ts`, `product-wizard-defaults.test.ts`):** every
  Step 1–3 boundary; SKU pattern accepts `SKU-RED-1001` and rejects `SKU-GR-1003`, `SKU-RE-1001`,
  lowercase; duplicate SKU custom test case-insensitive and path assignment; conditional
  `yup.when` required/omitted transitions; blank discount/extraPrice → 0; `toCreateProductRequest`
  conditional omission and numeric mapping; `productToFormDefaults` round-trip for a synthesized
  product including variations/fragile/notes; `EMPTY_PRODUCT_FORM_VALUES`.
- **Draft storage (`product-draft-storage.test.ts`):** read/write/clear with valid JSON; invalid JSON,
  missing fields, wrong types, wrong/missing schemaVersion remove the key and return null; storage
  getItem/setItem throws are caught; SSR/window undefined returns null; no logs.
- **Draft slice (`product-draft-slice.test.ts`):** hydrate/save/discard/queueCreate/clearPendingCreate/
  completeCreate; queueCreate no-op when pending; `completeCreate` sets `sessionLocalCreated: true`
  which survives later local cleanup/pending clear and resets on reload; selectors
  `selectSessionLocalCreated` and draftTitle fallback `Untitled product`.
- **Session product SKU (`product-sku.test.ts`):** all 24 DummyJSON category prefixes; brand/title
  normalization and `BRD`/`PRD` fallbacks; `GRO-BRD-WAT-042` example; 3-digit sequence padding;
  output matches `SESSION_PRODUCT_SKU_PATTERN`.
- **Session product (`session-product.test.ts`):** `allocateSessionIdentity(values)` sequence -1/-2
  and `CAT-BRD-TITLE-001`/`...-002` (e.g. `SMA-PRO-SPE-001` for the test values); reset hook restarts
  id and suffix; synthesized fields/defaults/availability/conditional fields; variation copy.
- **Cache patch (`cache-patch.test.ts`):** `patchProductCreate` prepends without dropping rows,
  increments total, is a no-op for an id already present, and `undo()` restores the exact prior
  snapshot; no-op when cached default page absent; update/delete work on negative ids;
  `buildOptimisticProduct` preserves `isSessionLocal`; API patch rules unchanged. Renderer keeps
  `products.slice(0, PAGE_SIZE)` visible and restores displaced rows after local delete.
- **Products API (`products-api.test.ts`):** createProduct accepts any 2xx with any/empty/non-JSON
  body via text response handler and returns `{ ok: true }`; non-2xx/network normalized;
  `drawMutationFailure` true returns simulated without fetch; Retry/args; existing endpoints
  unchanged; `simulateSessionMutation` draws once and resolves/rejects without HTTP.
- **Results model (`use-products-results-model.test.ts`):** a default-page cache array of 13 rows
  renders exactly 12 visible rows (first 12 including session rows); local delete exposes the
  retained 12th server row; with `sessionLocalCreated` true, search-only (`q` + `limit: 0`, title
  substring), category-only (`slug` + `limit: 0`, category match/drop after local edit), sort-only
  (`limit: 0` + `sortBy`/`order`, session row sorted with server rows incl. last-page placement),
  and combined client-mode views overlay session rows with combined totals; deleting the last
  session row in a filtered view causes zero GET/POST/PUT/DELETE; no-session views keep Phase 1
  paged requests and client-mode slices unchanged.
- **Query plan (`query-plan.test.ts`):** `toFullListPlan` expands search/category/sort server plans
  to `{ limit: 0, mode: "client" }` (retaining `sortBy`/`order`, dropping `skip`) and returns existing
  client plans unchanged; Phase 1 `buildQueryPlan`/`applyClientStage` outputs unchanged.
- **Session overlay helpers (`session-overlay.test.ts`):** `isSessionLocalProduct`; title-only
  case-insensitive trimmed search matching; session-first merge dedupes by id without mutating input.
- **Wizard components:** React Hook Form integration with RTL for each step; focus first invalid
  order; Back/Edit preservation; Variations add/remove row identity and duplicate path; conditional
  uncheck clears errors/omits keys; Resume dialog focus trap/Escape/backdrop no-close/initial focus;
  Topbar ButtonLink semantics/aria; stepper aria-current/labels; skeleton no img/svg and fixed boxes.

Integration tests (Vitest + RTL + MSW):

- **Wizard draft flow:** mount `/products/new` with no storage → blank Step1, no prompt; type/step
  changes assert Redux draft + localStorage; remount with stored draft → prompt + prefilled form
  behind dialog; Resume restores step/values/focus; Discard clears storage/Redux and resets; corrupt
  storage ignored; store throw scenario leaves form usable; refresh/back/forward simulation.
- **Wizard validation flow:** Step 1 invalid messages/focus, Step 2 SKU duplicate/invalid rows,
  empty variations valid, Step 3 fragile conditional messages/omission, Review Edit jumps, whole-form
  validation jumps to first invalid step without POST/localStorage clear.
- **Create optimistic success:** prime cache via MSW `GET /products?limit=12&skip=0`; Save valid →
  navigate `/products?page=1`, row appears at top with `Saving…`, disabled actions, one POST with
  exact body; delayed 201 resolves → badge, enabled actions, success toast copy/timer, draft key
  removed, no extra GET/PUT/DELETE; range 1–12 of 195. Direct `/products/new` mount runs priming
  once; delayed priming keeps `Save product` disabled with no `Saving…`; priming failure shows
  inline `Couldn't load the directory. Try again.` + `Retry` and sends no POST; a successful Retry
  enables Save. Cache-hit path sends no priming GET.
- **Session overlay:** after a successful create, search/category/sort views issue full-list
  `limit=0` requests (no skip), include matching session rows with correct sort/page/total/range,
  and keep offset-free client pagination; local edit/delete in a filtered view updates/removes the
  overlay with zero GET/PUT/DELETE; deleting the last session row keeps the full-list plan without
  refetch; no session create keeps Phase 1 paged requests; reload restores 194 API rows.
- **Create failure:** `Math.random` stubs below/above 0.2 and MSW 500/network; simulated sends zero
  POST; row removed/total 194; error toast/Retry; Retry re-inserts/re-POSTs fresh random; success on
  retry; pending disables Save/Retry; double-click one request; draft key/values remain until
  success/resume.
- **Local edit/delete:** open Edit on created row → all fields populated; save with random 0.1 rolls
  back and retries locally; success updates row without any PUT; `isSessionLocal` remains true so
  subsequent Delete is local; Delete random failure rollback/Retry/success without DELETE; API row
  edit/delete still hits PUT/DELETE with Phase 1 copy/timer/rollback.
- **Repeated create:** two successes sequential local ids/SKUs, both rows; failure+retry one handoff;
  save disabled while pending; a handoff older than 5 s is dropped with zero POST/no toast and
  draft remains; handoff on a non-`/products` route is cleared without POST.
- **Phase 1 regressions:** run existing directory integration tests plus the SKU change updates and
  shared-import compile; Edit dialog tests confirm no draft prompt/storage access; Topbar link visible
  on all breakpoints and no other action; draft storage absent during pure `/products` session.

Playwright end-to-end (`e2e/inventory-wizard.spec.ts` plus existing suites):

- Full happy path at 1280 and 390: open `/products`, click New product, fill Step 1, Step 2 with two
  variations (one invalid SKU error then fixed), Step 3 fragile on, Review edit-return without data
  loss, Save product → row appears with Saving then enabled, toast, range; edit created row prefill
  and change; delete created row; reload shows 194 and no draft.
- Draft path: type fields, reload `/products/new`, assert `Resume saved product draft?` + draft
  title; Escape/backdrop does nothing; Resume restores step/values; reload again and Discard clears
  and blank Step 1; refresh after Discard has no prompt.
- Failure path: intercept POST 500 or stub random; row rollback and error Toast; click Retry with
  success handler; success toast/draft cleared; verify no double write.
- Accessibility: axe on every step/error/variation/fragile/Review/Resume/directory state; keyboard-
  only run; focus restoration assertions. Responsive screenshots at 390, 768, 1280, 1920 compared to
  design frames; visual check Topbar action. Performance traces/Lighthouse for CLS/LCP/INP and build
  route JS size; CSP/headers unchanged.

Manual verification steps: run `npm run verify`; run dev server and inspect `/products` Topbar at
390/768/1280/1920; walk create + draft refresh/close + discard + failure Retry; open Edit on created
then delete; verify MSW/Network tab shows one POST create, zero PUT/DELETE for created rows, one
priming GET only when cache cold; check `Application → Local Storage` shows only the draft key during
wizard and is removed after Discard/Save success; keyboard-only pass; axe; Lighthouse mobile/desktop.

## 12. Task breakdown

Ordered; each task is independently mergeable and reviewable, names its files and the acceptance
criteria it satisfies. Dependencies are listed in the last column.

| # | Task | Files touched | Acceptance criteria | Depends on |
|---|---|---|---|---|
| 1 | Promote shared UI primitives to cross-route folders, add `ButtonLink`, update all primitive imports/tests; elevate `no-explicit-any`/`no-non-null-assertion` ESLint rules to error and fix existing violations in touched/new files; no behavior change | `src/components/Icon.tsx`, `src/components/ui/{Badge,Button,ButtonLink,FieldCheckbox,FieldHint,FieldInput,FieldSelect,FieldTextarea,ModalDialog,SegmentedView,SkeletonAvatar,SkeletonButton,SkeletonImage,SkeletonText,Toast}.tsx` plus moved tests; route components under `src/app/products/(directory)/_components` and `loading.tsx`/`error.tsx` primitive imports (import lines only); delete `src/app/products/(directory)/_components/ui/*`; `eslint.config.js` | AC1 (shared primitives + lint gate), AC23 (shared primitive part), AC24 (token/no raw hex), AC22 partial, AC25 (rule elevation part) | None |
| 2 | Promote shared create/edit wizard: schema/defaults/step fields, category helpers, `CategoryErrorInline`, `StockroomBrand`, `ProductWizardForm/Stepper/Review`, categories hook, `use-product-wizard-form`; switch EditProductDialog to shared wizard in edit mode; apply 3-letter SKU rule in `SKU_PATTERN`/tests/hints; delete route-private duplicates | `src/lib/{product-wizard-schema,product-wizard-defaults,product-category-options,product-category-label}.ts`, `src/components/products/{StockroomBrand,CategoryErrorInline,ProductWizardForm,ProductWizardStepper,ProductWizardReview}.tsx`, `src/components/products/ProductWizard/{StepBasicInfo,StepPricingStock,StepShipping,VariationsField,CategoryField}.tsx`, `src/hooks/{use-product-categories,use-product-wizard-form}.ts`, `src/constants/inventory.ts` (SKU pattern only), `src/app/products/(directory)/_components/{EditProductDialog,CategorySelect,FilterDrawer,ProductsTable,ProductsCardGrid}.tsx`, `src/app/products/(directory)/_hooks/use-products-results-model.ts`, all route files importing the deleted category/categories paths, moved tests; delete route-private `CategoryErrorInline.test.tsx` too; delete route-private `EditProductForm/Stepper/Review/Step*`, `_lib/edit-product-*`, `_lib/category-options.ts`, `_lib/category-label.ts`, `_components/CategoryErrorInline.tsx`, `_hooks/use-product-categories.ts` | AC1 (shared wizard part), AC6 (Edit SKU), AC8 (shared copy), AC18 (defaults support), AC22 | 1 |
| 3 | Extend product types, RTK Query create mutation, session identity/builder, cache patch/preserve marker, local-simulation helper with `simulateSessionMutation`; update BadgeStock/useProductMutations imports; add MSW POST handler/fixtures | `src/types/product.types.ts`, `src/store/api/{products-api,cache-patch,simulated-failure}.ts`, `src/lib/{session-product,product-availability,optimistic-product}.ts`, `src/app/products/(directory)/_components/BadgeStock.tsx`, `src/app/products/(directory)/_hooks/use-product-mutations.ts` (imports only in this task), `src/testing/msw/handlers.ts`, `src/testing/fixtures/{products,categories}.ts`, tests `products-api.test.ts`, `cache-patch.test.ts`, `session-product.test.ts`, `simulated-failure.test.ts`, `handlers.test.ts`; delete route-private `_lib/availability.ts`, `_lib/availability.test.ts`, `_lib/optimistic-product.ts`, `_lib/optimistic-product.test.ts`; update moved `optimistic-product.ts` import to `./product-availability` | AC1 (types/shared helpers), AC15, AC16 partial, AC17 partial, AC18 partial, AC19 partial, AC20 partial | 2 |
| 4 | Add draft slice with `queuedAt` handoff, structural draft storage helper and store wiring | `src/store/product-draft-slice.ts`, `src/store/product-draft-slice.test.ts`, `src/store/index.ts`, `src/store/store.test.ts`, `src/lib/product-draft-storage.ts`, `src/lib/product-draft-storage.test.ts` | AC1, AC10, AC11 partial, AC13, AC15 partial | 3 |
| 5 | Enable Topbar `New product` ButtonLink and responsive header heights; update ProductsTopbar tests/screenshots | `src/app/products/(directory)/_components/ProductsTopbar.tsx`, `ProductsTopbar.test.tsx`, Topbar-related e2e/visual fixtures | AC3, AC23 (link/accessibility), AC24, AC26 partial | 1, 2 |
| 6 | Add `/products/new` route shell, header, skeleton and loading boundary | `src/app/products/new/page.tsx`, `page.test.tsx`, `loading.tsx`, `_components/{NewProductHeader,NewProductHeader.test,NewProductPageSkeleton,NewProductPageSkeleton.test}.tsx` | AC2, AC4 partial, AC23 (skeleton/header), AC24 partial, AC26 partial, AC27 partial | 1, 2, 5 |
| 7 | Implement draft hook and ResumeDraftDialog: hydration, prompt, Resume/Discard, autosave subscription and storage semantics; accept `methods` supplied by owner page | `src/app/products/new/_hooks/use-product-draft.ts`, `use-product-draft.test.tsx`, `_components/ResumeDraftDialog.tsx`, `ResumeDraftDialog.test.tsx` | AC10, AC11, AC12, AC13, AC23 (dialog/keyboard) | 4, 6 |
| 8 | Implement NewProductPage wizard wiring and submit hook: `useProductWizardForm` ownership, step state, priming gate/Retry, validation submission, queue handoff/navigation | `_components/NewProductPage.tsx`, `NewProductPage.test.tsx`, `_hooks/use-new-product-submit.ts`, `use-new-product-submit.test.tsx` | AC4, AC5, AC6, AC7, AC8, AC9, AC14 (form/nav/gate part), AC15 (request part), AC23, AC24 | 2, 3, 4, 6, 7 |
| 9 | Wire directory create handoff and local session edit/delete in mutation hook; extend ProductsDirectory optimistic apply/expiry/clear/Toast/Retry and draft clear; slice retained rows in results model; add unit/integration coverage using task-3 MSW handlers | `src/app/products/(directory)/_components/ProductsDirectory.tsx`, `ProductsDirectory.test.tsx`, `src/app/products/(directory)/_hooks/use-product-mutations.ts`, `use-product-mutations.test.tsx`, `src/app/products/(directory)/_hooks/use-products-results-model.ts`, `use-products-results-model.test.ts` | AC14, AC15, AC16, AC17, AC18, AC19, AC20, AC21, AC22, AC26, AC27 | 3, 4, 6, 8 |
| 9a | Scope the products loading boundary to the directory route and colocate directory modules under the `(directory)` route group (owner request after task 9): move `page.tsx`/`loading.tsx` into `(directory)`, move `_components`/`_hooks`/`_lib` and existing `inventory-{browse,delete,edit}.test.tsx` under `(directory)`, update imports; keep `products/error.tsx` at the parent boundary and `new/` private modules separate | `src/app/products/(directory)/{page,loading,page.test,loading.test}.tsx`, `src/app/products/(directory)/_components/*`, `_hooks/*`, `_lib/*`, `src/app/products/(directory)/inventory-{browse,delete,edit}.test.tsx`; no behavior change | AC2, AC27 | 9 |
| 9b | Add session-local overlay for search/category/sort (owner amendment after task 9): `sessionLocalCreated` flag on completeCreate, `toFullListPlan` full-list plan expansion, cached default-page session rows filtered by title search/category and merged session-first, client category/sort/page slicing and combined totals/ranges/pagination; zero network for local edit/delete in filtered views; no refetch after deleting the last session row | `src/store/{product-draft-slice,product-draft-slice.test,store.test}.ts`, `src/app/products/(directory)/_lib/{query-plan,query-plan.test,session-overlay,session-overlay.test}.ts`, `src/app/products/(directory)/_hooks/use-products-results-model{,.test}.tsx` | AC16, AC19, AC20, AC21 (amended), AC22 | 9a |
| 9c | Replace `SKU-NEW-nnnn` session SKUs with DummyJSON-style `CAT-BRD-TITLE-NNN` via `product-sku.ts` (category/brand/title 3-letter codes, `BRD`/`PRD` fallbacks, 3-digit session sequence); update allocator, submit call, constants and tests; variation `SKU-XXX-0000` rule unchanged | `src/lib/{product-sku.ts,product-sku.test.ts,session-product.ts,session-product.test.ts}`, `src/constants/inventory.ts`, `src/app/products/new/_hooks/use-new-product-submit.ts`, affected SKU fixtures/tests | AC15, AC16, AC18, AC19, AC21 (amended) | 3, 9a |
| 10 | Add new integration suites for draft, create, local edit/delete, direct URL and repeated creates (consume task-3 handlers/fixtures) | `src/app/products/new/inventory-wizard.test.tsx`, `src/app/products/(directory)/inventory-create.test.tsx`, `src/app/products/(directory)/inventory-local-edit.test.tsx`, `src/app/products/(directory)/inventory-local-delete.test.tsx` | AC4–AC21, AC27 | 7, 8, 9, 9a, 9b, 9c |
| 11 | Add Playwright wizard flow, axe, responsive visual checks, performance/budget verification; update existing e2e suites for shared paths/SKU/Topbar | `e2e/inventory-wizard.spec.ts`, `e2e/inventory-browse.spec.ts`, `e2e/inventory-edit.spec.ts`, `e2e/inventory-delete.spec.ts`, `playwright.config.ts` if needed, screenshot/budget scripts, `test-results` not committed | AC23, AC24, AC25 partial, AC26, AC27 | 10 |
| 12 | Update documentation: record Phase 2 amendments/overrides/SKU/localStorage/shared folders in `AGENTS.md` and README notes; no source behavior change | `AGENTS.md`, `README.md`, owner-approved `docs/specs/02-multi-step-product-wizard.md` pointers if approved | AC1 (docs), AC25 (doc/gate record) | 1–11 |
| 13 | Final verification and cleanup: run `npm run verify`, fix residual lint/type/test/build/security/a11y/perf issues, confirm no duplicate files or placeholders remain | Any files reported by verification; no new feature scope | AC1–AC27 | 1–12 |

## 13. Review record

| Reviewer | Severity | Finding | Resolution |
|---|---|---|---|
| frontend-senior | Blocking | 1 — Priming failure lost the created product while clearing draft | Fixed: Save gated on priming success; failure shows inline `Couldn't load the directory. Try again.` + Retry and blocks POST/queue/navigation/draft clear; direct URL priming per owner 13A. §4.1 step 6, §4.4 steps 1–2/5, §5.3, §8.2, AC14/27 |
| frontend-senior | Blocking | 2 — Priming-wait contract unimplementable/contradictory | Fixed: `useLazyGetProductsQuery().trigger({limit:12,skip:0}, true)` once on mount (preferCacheValue true), no-op catch on trigger promise, state subscription; only Save disabled until success; Continue/Back/Review/Edit enabled; no `Saving…` during priming. §4.1, §4.4, §5.3, §8.2, §8.4, §8.6, AC14 |
| frontend-senior | Blocking | 3 — RHF ownership/wiring mismatched | Fixed: `useProductWizardForm` is the single `useForm` owner in NewProductPage/EditProductDialog; passes `methods` into presentational ProductWizardForm and `use-product-draft`; added `onCategoryChange`; §8.1/§8.3, tasks 2/7/8 |
| frontend-senior | Major | 4 — Task 2 compile break / missing promotions | Fixed: promote `product-category-options.ts`, `product-category-label.ts`, `CategoryErrorInline.tsx`, `StockroomBrand.tsx`; task 2 updates CategorySelect/FilterDrawer/Edit imports; task 3 moves availability/optimistic helpers and updates BadgeStock/use-product-mutations imports. §8.1, §12 |
| frontend-senior | Major | 5 — `patchProductCreate` dropped 12th cached row | Fixed: prepend without dropping; renderer slices first 12; `patchProductCreate` no-op on existing id; undo snapshot; local delete restores retained rows; tests/AC16/20 updated. §4.4 step 2, §4.5 step 6, §5.4, §8.2 |
| frontend-senior | Major | 6 — Retry vs new-create identity contradiction | Fixed: Retry reuses queued `PendingCreate` product/request/id/SKU; only fresh create allocates next identity; failed attempt consumes sequence number. §4.4 step 6, AC15/17/21 |
| frontend-senior | Major | 7 — ProductsDirectory layout effect not StrictMode-idempotent | Fixed: `consumedLocalIdsRef` guard; `patchProductCreate` no-op if id present; mount effect starts attempt once per local id; double-invoke test added. §8.2, §11, task 9 |
| frontend-senior | Major | 8 — Local-only mutation mechanism underspecified | Fixed: named `simulateSessionMutation<T>` in `src/store/api/simulated-failure.ts`; one draw, zero HTTP; owner confirmed 12A (local-only + 20% simulation) in §13 decision table; unit/integration tests named. §8.1/§8.2, §11 |
| frontend-senior | Major | 9 — Topbar tablet/phone content contradicted Phase 1/repo | Fixed: §8.4 now states implemented repo behavior (brand+subtitle at every breakpoint), D-9 heights and New product button alignment; §2 amendments and task 5 update Topbar tests/spec. AC3/24 |
| frontend-senior | Major | 10 — Phone/tablet layouts for Steps 2–4 missing | Fixed: added derived responsive rules for 768–1023 and <768 covering fields, variation row cards/stacking, column heads, Review cards, actions, no horizontal scroll; §8.4, AC24 |
| frontend-senior | Major | 11 — Route-change focus management missing | Fixed: added route-change focus rule (H1/first control, Resume override; created row Edit on success/H1 on pending/rollback; never body) in §8.5 and AC23. §4.1 focus updated |
| frontend-senior | Major | 12 — CreateProductResponse type contradicted 2xx acceptance | Fixed: `CreateProductResponse = { ok: true }`; `createProduct` uses text response handler and ignores any 2xx body; non-2xx/transport only failure; §5.2, §6.2, §8.2, AC15 |
| frontend-senior | Major | 13 — Conditional-field values vs draft shape and field count | Fixed: both conditional fields stay in `ProductWizardFormValues`; unchecking only hides/clears errors and omits both keys from requests; corrected 15-field count in AC10/§8.7; §4.2 step 4 |
| frontend-senior | Medium | 14 — Draft structural schema had two owners | Fixed: `product-draft-storage.ts` owns structural schema and `productDraftStorageSchema`; `product-wizard-schema.ts` owns only form schemas; task 4 updated. §6.3, §8.1, §12 |
| frontend-senior | Medium | 15 — Task files duplicated / dependencies not mergeable | Fixed: §12 tasks 1–13 rewritten with single-owner assignments for new/moved files (StockroomBrand task 2, availability/optimistic task 3, MSW handler/fixtures task 3, eslint rules task 1, AGENTS task 12); import-only edits that intersect later task files are dependency-ordered; `loading.tsx` is task 1 only; acceptance mappings corrected |
| frontend-senior | Medium | 16 — Draft-saved toast false when localStorage unavailable | Fixed: copy now `Your draft is still saved in this tab. Try again.` (true in Redux tab memory); storage-throw test added. §4.4/§8.4, AC17 |
| frontend-senior | Medium | 17 — AC25 any/non-null scan had no gate | Fixed: AC25 names ESLint rules set to `error` in task 1 and `npm run lint`/`npm run verify`; source scan removed. §10, §12 |
| frontend-senior | Medium | 18 — pendingCreate lifetime unbounded / Toast Retry lost on unmount | Fixed: `PendingCreate.queuedAt`, 5-second consume/expire rule and clear on stale/wrong route; Retry loss on unmount documented; race tests in §11. §4.4 step 6, §6.2, §8.2 |
| frontend-senior | Medium | 19 — Phase 1 amendments list incomplete | Fixed: §2 amendments rows added for §3, AC14/29/30, §8.4 Topbar, §8.5 copy/Topbar rule; Phase 1 decisions otherwise canonical |
| frontend-senior | Low | 20 — Resume focus wording inconsistent | Fixed: §4.1 now matches §8.3/AC12 (restored step first control; Step 4 → first Edit button); route focus rule consistent |
| frontend-senior | Low | 21 — Skeleton measurement inconsistent | Fixed: skeleton describes measured 86/86/134 field blocks with 24px padding and 386px ≥768 card; stacked phone heights; AC26 updated. §8.1/§8.4 |
| frontend-senior | Low | 22 — D-16 / frame references incomplete | Fixed: D-16 listed in §8.4 notes; frame coverage confirms phone/tablet Steps 2–4 use derived responsive rules; D-16 retained in §1/§13 |
| owner (round 3 clarification) | Decision | 12A local-only Edit/Delete for session-created products (20% simulated failure, no HTTP); 13A priming direct URL; 14 keep `3 - Shipping & supplier` as Edit wording | Locked in owner decisions table; §5.4/§8.2 local branches and priming updated; no supplier fields remain |
| frontend-senior (round 4 re-review) | Blocking | R1 — `useLazyGetProductsQuery().trigger(args)` default `preferCacheValue=false` forces refetch on cache hit; `.unwrap()` unhandled rejection | Fixed: `trigger({limit:12,skip:0}, true)` once on mount and on Retry; no-op catch on trigger promise; UI driven by subscribed state. §4.1 step 6, §5.3, §8.2, AC14 |
| frontend-senior (round 4 re-review) | Blocking | R2 — Task 2 omitted compile-breaking import updates (`ProductsCardGrid`, `ProductsTable`, `use-products-results-model`) | Fixed: task 2 files include those importers plus `CategoryErrorInline.test.tsx` deletion; all route importers of moved category/categories paths listed. §8.1, §12 task 2 |
| frontend-senior (round 4 re-review) | Blocking | R3 — Task 3 omitted deletion of route-private `availability.ts`/`optimistic-product.ts` and their tests, and relative availability import in moved helper | Fixed: task 3 lists both deletions/tests and updates moved `optimistic-product.ts` import to `./product-availability`. §8.1, §12 task 3, AC1 |
| frontend-senior (round 4 re-review) | Blocking | R4 — The 12-row retained-cache renderer slice had no owning file/task | Fixed: `use-products-results-model.ts` added to §8.1 (slices server-mode results to `PAGE_SIZE` for display) and task 9 owns it plus `use-products-results-model.test.ts`; integration tests added. §8.2/§4.4, §11 |
| frontend-senior (round 4 re-review) | Blocking | R5 — Stored draft never applied to RHF after hydration (form initialized empty, `defaultValues are draft.values` impossible) | Fixed: hydration calls `methods.reset(draft.values)` + `setCurrentStep(draft.currentStep)` before `hydrated=true`; §8.3 steps 2–3, §8.1 hook row, task 7, draft integration test updated. §4.1 |
| frontend-senior (round 4 re-review) | Major | R6 — AC7 said conditional fields absent from form values, contradicting §4.2/§6.2/AC10; §8.6 ambiguous | Fixed: AC7 and §8.6 wording now say hidden from DOM, keys retained in `ProductWizardFormValues` (`false`/`""` or preserved text), omitted only from requests; unchecking clears errors and preserves stored values. §4.2 step 4 |
| frontend-senior (round 4 re-review) | Data-model risk | R7 — Session product not in search/category/sort/page-2+ views; page 2 skip hides original 12th server row; total 195 over 194 server rows | Fixed by documenting accepted session limitations in §4.5 step 6, §5.4 and AC21 (row exists only in default unsorted first-page cache; no offset reindexing; reload restores 194); no reindex scope added |
| frontend-senior (round 4 re-review) | Low | R8 — 5-second handoff expiry silently drops a valid create with no feedback | Fixed: §4.4 step 6 states expired/off-route handoff clears silently (no POST/row/toast, draft remains resumable); §11 tests assert zero POST and draft retention |
| frontend-senior (round 4 re-review) | Low | R9 — Task file ownership overlap (`loading.tsx` in tasks 1 and 5; broad import edits) | Fixed: `loading.tsx` assigned only to task 1; task 5 lists Topbar files/visual fixtures only; §13 row 15 resolution corrected to single-owner for new/moved files with dependency-ordered import-only edits |
| frontend-senior (round 4 re-review) | Low | R10 — Lint rule elevation only in task 12 after source written | Fixed: ESLint rule elevation and existing-violation fixes moved to task 1; task 12 is docs only; AC25 references task 1. §12, §10 |
| frontend-senior (round 4 re-review) | Low | R11 — §6.2 intro vs rows type ownership wording inconsistent | Fixed: §6.2 intro now names form/schema types owned by `product-wizard-schema.ts`, request/response by `product.types.ts`, draft state types by `product-draft-slice.ts`. §6.2, §8.1 |

| owner (post-task 9 amendment) | Decision | R7 accepted session limitation excluded session rows from search/category/sort | Superseded for search/category/sort by owner request: `sessionLocalCreated` + `toFullListPlan` + session overlay implemented in commit `165aa69`; §4.6, §5.4, §8.1/§8.2, AC19–AC21 and §11 updated; default page 2+ retained-row limitation stays |
| owner (post-task 9 amendment) | Decision | Session product SKU used `SKU-NEW-nnnn` | Superseded by owner request: DummyJSON-style `CAT-BRD-TITLE-NNN` built by `src/lib/product-sku.ts` (commit `9ca49ed`); §4.4, §6.1, §6.3, §8.1/§8.2, AC15/18/21, §11 updated; variation `SKU-XXX-0000` unchanged |
| owner (post-task 9 refactor) | Structure | Directory private modules lived under `src/app/products/_components`, `_hooks`, `_lib`; parent `loading.tsx` wrapped `/products/new` | Moved `/products` page/loading and directory modules into `src/app/products/(directory)/` (commit `727b769`); parent `products/error.tsx` still covers both routes; loading boundary scoped so `/products/new` shows only its own skeleton; paths synced throughout this spec |
| owner (post-audit validation amendment) | Decision | Validation enforced extra constraints beyond Feature 2: brand max 60, description max 2000, price/discount 2-decimal caps, variation color/size required and max lengths, extra-price ≥ 0 and decimal cap, shipping notes max 1000 | Removed in `src/lib/product-wizard-schema.ts` per owner request to follow Feature 2 only (decision 18A); Feature 2 minimal rules and SKU/duplicate/fragile rules remain; §4.2, §5.2, §8.6, AC5–AC7 updated; Category control and string-backed numeric inputs unchanged |

Owner decisions locked for Phase 2 (source of truth; recorded here and in `AGENTS.md` by task 12):

| Decision / override | Owner choice | Replaces / scope |
|---|---|---|
| 4 numbered steps: 3 data steps + Review | 1A | Ambiguous “3-step” wording in requirement; matches Design Product Wizard — Feature 2 |
| One shared create/edit wizard; promote shared modules | 2A | Phase 1 route-private wizard files; convention Rule 2 promotion |
| SKU rule `^SKU-[A-Z]{3}-[0-9]{4}$` for Create and Edit | 3A | Phase 1 §8.2/§8.6/AC18 `{2,4}` rule; requirement + design SKU error frame |
| Draft: Redux `draft` slice + `localStorage` key `stockroom.product-draft.v1`, single draft, no expiry, corrupt ignored | 4A | Phase 1 §6/§9/AGENTS “no localStorage” (this is the only persistence exception); convention state management override extends Phase 1 18A |
| Autosave on every field/step change synchronously; first non-default creates draft; pause during prompt | 5A | — |
| No Cancel/X on wizard; Resume dialog blocking, no X, Escape/backdrop no-op, initial focus Resume; Resume/Discard semantics | 6A | Design Dialog/Resume D-16 implemented exactly; Phase 1 Edit Cancel/no-draft unchanged |
| No supplier inputs; Step 3 stepper label `Shipping`; Review card heading `3 - Shipping & supplier` kept aligned with existing Edit wording | 7A + 14 | Requirement’s “Shipping & Supplier Details” title has no supplier fields; owner 14 keeps Edit copy (shared component) rather than removing supplier word |
| Created product shows in session directory and Edit pre-fills every entered property | 8B | DummyJSON echo-only `POST /products/add` (`id:195`, 8 fields, GET/PUT/DELETE 404) verified live; session-only synthesis |
| Create is optimistic insert + 20% simulated failure + rollback + Retry; success/error copy as specified | 9C | Extends Phase 1 simulated-failure scope from PUT/DELETE to POST create/local mutations |
| Topbar carries New product Button Primary+Plus compact 132×36 at all breakpoints | 10A / D-9 | Phase 1 “no New product button” scope exclusion; compact 132×36 is a design-approved header target below 44px (recorded accessibility exception) |
| Fresh Step 2 starts with zero variation rows; array may stay empty | 11A | Existing Phase 1 optional variations behavior retained |
| Session-created products are `isSessionLocal: true`; Edit/Delete are Redux-cache-only with 20% simulation, rollback/Retry, no HTTP | 12A | DummyJSON PUT/DELETE `/products/195` 404 verified live; avoids failed rollback on created products |
| `/products/new` primes `GET /products?limit=12&skip=0` on mount when cache lacks it; Save is enabled only after priming success (failure shows inline Retry); optimistic insert lands there; direct URL works | 13A | Adds a priming read on the new route only; Phase 1 directory request contract unchanged |
| Shared Review/Edit wording retained (`1 - Basic information`, `2 - Pricing & variations`, `3 - Shipping & supplier`); Create/Edit must align | 14 | Design D-16 frames show middle-dot headings; owner keeps existing Edit copy |
| Session-local rows participate in search/category/sort views: `sessionLocalCreated` flag + `toFullListPlan` full-list query + cached default-page overlay with title search, category filter, shared sort comparator and combined pagination | 15A | Supersedes R7 accepted limitation for search/category/sort; default unfiltered page 2+ still uses server `skip=(page-1)*12` and does not include session rows |
| Product-level session SKU uses the DummyJSON-style `CAT-BRD-TITLE-NNN` pattern (category/brand/title 3-letter codes + 3-digit session sequence; `BRD`/`PRD` fallbacks) | 16A | Supersedes `SKU-NEW-nnnn`; variation SKU rule `SKU-XXX-0000` unchanged |
| Directory route files and private modules colocate under the `(directory)` route group; `/products/loading.tsx` scopes to `/products` and `/products/new` keeps its own loading boundary | 17A | Clean boundaries per owner request; `products/error.tsx` remains one parent boundary for both routes |
| Validation follows the Feature 2 requirement only: title 3–100, required brand/category/description min 20, price > 0, integer stock ≥ 0, optional discount 0–99, SKU pattern and duplicate test, shipping positive numbers, fragile-conditional hazardous/min-10 notes; no extra max/decimal/optional-field rules | 18A | Owner audit clarification; supersedes earlier §5.2/§8.6/§10 extra constraints; RHF keeps numeric fields as strings with request-time number conversion and Category remains the existing API-fed listbox |
| Server-origin update uses `PUT /products/{id}` per the Public API Integration list | 19A | Supersedes `PATCH /products/{id}`; optimistic cache patch mechanics, 20% simulated failure, rollback, Retry, toasts and session-local zero-network behavior unchanged; Phase 1/2/3 specs, README, AGENTS, MSW and E2E mocks synced |
| Product preview dialog (eye action left of pencil): read-only all-field review with no stepper or edit actions; server-origin preview fetches fresh `GET /products/{id}` every open, session-local uses cache | 20A | Edit flow remains cache-prefilled with zero GET; preview load failure uses existing error Toast + Retry; action group is eye/pencil/trash 132×44 with names `View <title>`/`Edit <title>`/`Delete <title>`; Phase 1/2/3 specs, README and AGENTS synced |
| Product detail caching (RTK Query `getProduct`): fulfilled cache opens immediately with zero GET/no skeleton; cache miss fetches with skeleton; edit save patches an existing detail cache entry with undo/Retry but does not seed absent entries | 21A | Supersedes 20A source rule of fresh GET every open; edit A after preview shows updated detail without GET, edit B without cached detail fetches on preview; failure/Retry and session-local preview rules unchanged; Phase 1/2/3 specs, README and AGENTS synced |
| Session edit overlay: successful server-origin edits record optimistic product in memory; preview reads merge `{ ...serverProduct, ...sessionEdit }` for fresh fetches and cache hits so session values win while cache-miss B still fetches | 22A | Fixes preview/list mismatch after edit B; failed/rolled-back edits do not record, Retry success records, overlay resets on reload; Phase 1/2/3 specs, README and AGENTS synced |

Phase 2 convention overrides to record (also in `AGENTS.md` task 12):

| Override | Owner decision | Convention / prior rule it replaces |
|---|---|---|
| Redux `draft` slice + localStorage draft persistence for `/products/new` only; no server/user scoping; no expiry | 4A, 5A, 6A | Phase 1 no-localStorage/no-persistence rule; convention state management (Phase 1 18A Redux override extended) |
| 3-letter SKU pattern `^SKU-[A-Z]{3}-[0-9]{4}$` everywhere | 3A | Phase 1 approved spec `{2,4}` pattern |
| Topbar `New product` compact ButtonLink 132×36 at phone/tablet/desktop | 10A / D-9 | Phase 1 no-Topbar-action scope; touch-target 44px guideline has an explicit design exception for this compact header action |
| Priming `GET /products?limit=12&skip=0` on `/products/new` mount | 13A | Phase 1 “one categories request per session, one list request per URL change” only for `/products`; this is a separate wizard-route read |
| Session-created Edit/Delete make no HTTP request and use local 20% simulated failure | 12A, 9C | Phase 1 API-product PUT/DELETE contract remains for API products; this local contract applies only to `isSessionLocal` rows |
| Supplier wording retained on shared Step 3 Review heading with no supplier fields | 7A, 14 | Requirement title “Shipping & Supplier Details” has no supplier inputs; design frames use the wording |

No unresolved reviewer findings are present when this table has no `pending` rows.
