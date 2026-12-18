# AGENTS.md

This repository follows the **Frontend Code Convention (React + Next.js Web)**
(`conventions/frontend-web`, gbrain) together with the project specifications in
`docs/specs/01-inventory-directory-and-real-time-sync.md` (Phase 1),
`docs/specs/02-multi-step-product-wizard.md` (Phase 2) and
`docs/specs/03-automated-unit-integration-testing.md` (Phase 3). Where a spec records an
owner-approved override, the spec wins.

## Gates

Run before reporting any task:

```bash
npm run lint && npm run typecheck && npm run format:check && npm run test:coverage && npm run build && npm run verify:security
```

`npm run verify` chains exactly those six commands. `npm run test` stays the fast coverage-free loop
for local iteration; the gate runs `npm run test:coverage`, which enforces the scoped 80% coverage
thresholds below. A task is not done until every command passes.

Browser E2E is `npm run test:e2e` (Playwright; builds and starts the app on port 3100; use
`npm run test:e2e -- --headed` to watch). Run it for E2E-touching work; docs-only tasks use the
six-command gate above.

## Owner-approved overrides (spec section 13)

| Override                                                                                                                                                                                                                                                                   | Replaces                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Redux Toolkit + RTK Query on the client; the `filters` slice owns `search`, `category`, `sort`, `page`, the `ui` slice owns `viewMode`, and the RTK Query cache lives in the same store                                                                                    | Convention `components-and-state` state management and `data-fetching` server-first rules            |
| 3-way sync (C3C): Redux `filters` is the source of truth after URL hydration; the URL is a bidirectional mirror; RTK Query args/cache key derive from Redux filters                                                                                                        | Flow doc fixed decision that the URL is the single source of truth and filters are not kept in Redux |
| RTK Query cache lives in `src/store/api/` instead of `queries/`                                                                                                                                                                                                            | Convention `data-fetching` example layout                                                            |
| Contrast exception C1B: keep the exact design hexes for text pairs that fail WCAG AA normal-text contrast (`#8F8F99` text on white/sunken/canvas, `#D4441C` on `#FDEDE7`, `#1B7F4B` on `#E3F5EA`). Do not darken tokens. Axe excludes only the affected contrast selectors | Convention `routing-errors-and-a11y` contrast rule                                                   |
| Phase 2 UI: pixel styling, layout measurements and drawn copy follow `Stockroom.figcraft`; wizard logic, flow, data, validation, state, accessible names, focus and ARIA semantics follow `docs/specs/02-multi-step-product-wizard.md`                                     | Convention/figcraft default precedence where visual styling and behavior conflict                    |

## Project-specific rules

- No `any`, no non-null assertions. `strict`, `noImplicitAny`, `noUncheckedIndexedAccess`,
  `noImplicitOverride` are on.
- Palette tokens only in JSX; no raw hex colours in `className` (enforced by ESLint).
- Routes may not import another route's private folders (enforced by ESLint about `@/app/*/\*\*/_*`).
- One component per file: every `.tsx` component file exports exactly one React component;
  additional components (including skeletons) get their own PascalCase `.tsx` file. Component files
  contain only imports, exported types, the component function and code that needs its props,
  state, hooks or handlers. Module-scope helper functions, constants, class maps and configs live
  in route-private `_lib/`, shared domain `src/lib/`, or component-next `.ts` helper modules
  (`button-classes.ts`, `badge-classes.ts`). Orchestration lives in `_hooks/` custom hooks, pure
  derivations in `_lib/` (gbrain `conventions/frontend-web/structure-and-naming` and
  `components-and-state`).
- Phase 2 adds `/products/new` (four-step Product Wizard: Basic info → Pricing & stock → Shipping
  → Review), autosaved draft in localStorage key `stockroom.product-draft.v1` (`schemaVersion: 1`,
  15 form values + current step + savedAt) with `ResumeDraftDialog` Resume/Discard, and the
  `/products?page=1` create handoff (`POST /products/add`, simulated 20% failure, optimistic session
  row, 5000 ms pending-create expiry). Session-local create/edit/delete run in memory (no PUT or
  DELETE for session rows); session rows join search/category/sort through the cached default-page
  overlay and full-list `limit=0` queries. There is no backend, no authentication, and no
  persistence beyond the localStorage draft and in-memory RTK Query cache; reload resets session
  rows.
- Product preview (owner 20A/21A): each action group renders eye/pencil/trash (132×44) with names
  `View <title>`/`Edit <title>`/`Delete <title>`. The eye opens a read-only `Product preview` dialog
  immediately with the shared all-field review sections and no stepper or edit actions; a fulfilled
  `getProduct` detail cache entry renders cached data with no GET/no skeleton, while a cache miss
  shows a review-shaped `aria-busy` skeleton during fresh `GET /products/{id}`. Session-local preview
  uses cached row with zero HTTP/no skeleton; closing while loading ignores late responses;
  cache-miss load failure closes the dialog and shows the error Toast with Retry. Edit stays
  cache-prefilled with zero `GET /products/{id}`; edit save patches an existing `getProduct` detail
  cache entry optimistically with rollback/Retry but never seeds an absent entry (edit A → preview
  shows updated detail without GET; edit B → preview fetches); successful server-origin edits
  record a `sessionEdits` overlay applied over fresh fetched and cached server data so preview
  matches the list after edit B (failed edits do not overlay; overlay resets on reload). Preview
  shares Edit's sheet/dialog enter/exit animation and close transition
  (`use-dialog-close-transition.ts`, 260 ms fallback, reduced-motion immediate close).
- Session product SKUs follow DummyJSON `CAT-BRD-TITLE-NNN` (first three uppercase letters of
  category/brand/title; `BRD`/`PRD` fallbacks for missing brand/short title; 3-digit session
  sequence). Variation SKUs keep the `SKU-XXX-0000` (`SKU_PATTERN`) rule.
- Where the design file (`Stockroom.figcraft`) and the spec disagree, the spec governs logic,
  data and dynamic values; the figcraft file governs UI styling and layout measurements.
- Coverage gate (Phase 3): `npm run test:coverage` enforces ≥ 80% statements, branches, functions and
  lines on the scoped aggregate of `src/lib/**`, `src/store/**` and `src/app/products/**/_lib/**`,
  excluding `src/lib/fonts.ts` and `**/*.test.{ts,tsx}`. There is no per-file floor. Reports are
  written to the gitignored `coverage/` directory (`coverage-summary.json` is the machine-readable
  totals file).
- Integration tests never contact the live DummyJSON origin. The MSW node server in `src/testing/`
  intercepts every request, `src/testing/setup.ts` starts it with
  `server.listen({ onUnhandledFrame: "error" })` so unmocked requests fail, and only
  `POST /products/add` is registered for the add path (`GET` on that origin path is 404 and is never
  requested).

## Tooling compatibility pins

ESLint is pinned to 9.39.5 (ESLint 10 is not yet accepted by the peer range of
`eslint-import-resolver-typescript`'s `eslint-plugin-import` dependency), and TypeScript is pinned to
6.0.3 because `eslint-config-next@16.5.2` declares `typescript >=4.8.4 <6.1.0`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
