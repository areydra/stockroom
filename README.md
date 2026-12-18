# Stockroom

Stockroom is a frontend-only product inventory directory. Phase 1 ships the `/products`
directory: browse DummyJSON catalog products, search, filter by category, sort, paginate, switch
between table and card views, edit a product and delete a product with optimistic updates. Phase 2
adds `/products/new`: a four-step Product Wizard with autosaved drafts, Resume/Discard, in-session
product creation, session-local edit/delete, derived `CAT-BRD-TITLE-NNN` SKUs and session overlay
for search, category and sort. Phase 3 adds the automated unit and integration test gate: Vitest v8
coverage with 80% thresholds on the validation, helper and Redux scope, React Testing Library
component flows and MSW-backed interception of `POST /products/add`. The directory also has a
read-only Product preview dialog opened from the eye button beside Edit: server-origin products
fetch fresh `GET /products/{id}` on every preview open, session-local rows render from cache, and
the existing Edit flow stays cache-prefilled without single-product GETs.

## Stack

- Next.js 16 (App Router, `src/proxy.ts`), React 19, strict TypeScript
- Tailwind CSS v4 with `@theme` tokens in `src/app/globals.css`
- Redux Toolkit + RTK Query (`filters`, `ui`, `api`, `draft` slices under `src/store/`)
- React Hook Form + Yup (shared create/edit Product Wizard schema)
- localStorage draft (`stockroom.product-draft.v1`) for wizard persistence; session rows live in
  memory
- Vitest + React Testing Library + MSW, Playwright + axe

## Getting started

Requires Node.js >= 22 and npm.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`.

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

## Testing and coverage

- `npm run test` runs the fast, coverage-free unit and integration suite.
- `npm run test:coverage` runs the same suite with the v8 coverage provider, writes `text`,
  `text-summary` and `json-summary` reports to the gitignored `coverage/` directory
  (`coverage/coverage-summary.json` holds the totals), and fails when the scoped aggregate drops
  below 80% for statements, branches, functions or lines. `npm run verify` uses this command as its
  test step.
- Scope: `src/lib/**`, `src/store/**` and `src/app/products/**/_lib/**`, excluding
  `src/lib/fonts.ts` and `**/*.test.{ts,tsx}`. Thresholds apply to the aggregate; there is no
  per-file floor.
- Tests run with Vitest, React Testing Library and the MSW node server in `src/testing/`. MSW serves
  fixtures for every DummyJSON endpoint the app calls (including the `POST /products/add` 201 echo)
  and starts with `onUnhandledFrame: "error"`, so no test reaches the live origin.
  `GET https://dummyjson.com/products/add` is not an endpoint (404 at origin) and is never requested.

## Data and API

All data comes from the public DummyJSON API (`https://dummyjson.com`) and images from
`https://cdn.dummyjson.com`. There is no backend, no authentication and no persistence beyond the
wizard draft in localStorage:

- `/products/new` autosaves `{ schemaVersion: 1, values, currentStep, savedAt }` to localStorage key
  `stockroom.product-draft.v1` (cleared on save success/discard/invalid format) and opens
  `ResumeDraftDialog` on reload.
- Saving the wizard posts once to `POST /products/add` through the simulated-failure mutation
  (20% failure draw) and hands off to `/products?page=1`; the created row is session-local with a
  derived `CAT-BRD-TITLE-NNN` SKU.
- Session-local create/edit/delete update the RTK Query cache in memory (no POST handoff for edits;
  no PUT or DELETE for session rows) and overlay onto search/category/sort via full-list
  `limit=0` queries. A reload resets session rows and returns the 194 server products.
- The eye action button opens the read-only Product preview dialog immediately with all create/edit
  fields and no stepper or edit actions. A fulfilled `getProduct` detail cache entry opens the
  dialog immediately with cached data (second preview open = zero GET, no skeleton); a cache miss
  shows the review-shaped loading skeleton while fetching `GET /products/{id}`. Session-local rows
  render from cache at once, closing during the load ignores late responses, and failure closes
  the dialog and uses the error Toast with Retry. Edit saves patch an existing detail cache entry
  optimistically with rollback/Retry (updated preview, zero GET) but never seed an absent entry
  (preview still fetches); a successful server-origin edit also records an in-memory session
  overlay that preview applies over fetched/cached server data (edit B fetches with skeleton then
  shows session values matching the list); Edit remains cache-prefilled with no single-product GET.
  Preview matches Edit's sheet/dialog enter/exit animation and reduced-motion close behavior.
- Server-origin product edit/delete keep the Phase 1 PUT/DELETE flows with the same simulated
  failure and Retry behavior.

## Security

- `src/proxy.ts` generates a per-request nonce-based Content-Security-Policy and mirrors it on
  the response together with HSTS, `X-Content-Type-Options` and `Referrer-Policy`.
- No secrets or environment variables are required.
- `src/app/layout.tsx` sets `dynamic = "force-dynamic"` so request-time HTML carries the nonce.

## Project docs

- Phase 1 implementation contract: `docs/specs/01-inventory-directory-and-real-time-sync.md`.
- Phase 2 implementation contract: `docs/specs/02-multi-step-product-wizard.md`.
- Phase 3 implementation contract: `docs/specs/03-automated-unit-integration-testing.md`.

AI or human contributors should read `AGENTS.md` first.
