# Stockroom

Stockroom is a frontend-only product inventory directory. Phase 1 ships the `/products`
directory: browse DummyJSON catalog products, search, filter by category, sort, paginate, switch
between table and card views, edit a product and delete a product with optimistic updates. Phase 2
adds `/products/new`: a four-step Product Wizard with autosaved drafts, Resume/Discard, in-session
product creation, session-local edit/delete, derived `CAT-BRD-TITLE-NNN` SKUs and session overlay
for search, category and sort.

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

| Script                    | Purpose                                                     |
| ------------------------- | ----------------------------------------------------------- |
| `npm run dev`             | Next.js development server                                  |
| `npm run build`           | Production build                                            |
| `npm run start`           | Serve the production build                                  |
| `npm run lint`            | ESLint flat config                                          |
| `npm run typecheck`       | `tsc --noEmit`                                              |
| `npm run format:check`    | Prettier check                                              |
| `npm run test`            | Vitest unit and integration tests                           |
| `npm run test:e2e`        | Playwright end-to-end tests (use `-- --headed` to watch)    |
| `npm run verify:security` | Secret scan, security headers check and npm audit           |
| `npm run verify`          | lint, typecheck, format:check, test, build, verify:security |

`verify:security` boots `next start` on a free port when `SECURITY_BASE_URL` is unset and checks
the live CSP, HSTS, `X-Content-Type-Options` and `Referrer-Policy` headers plus inline-script
nonces.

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
  no PATCH or DELETE for session rows) and overlay onto search/category/sort via full-list
  `limit=0` queries. A reload resets session rows and returns the 194 server products.
- Server-origin product edit/delete keep the Phase 1 PATCH/DELETE flows with the same simulated
  failure and Retry behavior.

## Security

- `src/proxy.ts` generates a per-request nonce-based Content-Security-Policy and mirrors it on
  the response together with HSTS, `X-Content-Type-Options` and `Referrer-Policy`.
- No secrets or environment variables are required.
- `src/app/layout.tsx` sets `dynamic = "force-dynamic"` so request-time HTML carries the nonce.

## Project docs

- Phase 1 implementation contract: `docs/specs/01-inventory-directory-and-real-time-sync.md`.
- Phase 2 implementation contract: `docs/specs/02-multi-step-product-wizard.md`.

AI or human contributors should read `AGENTS.md` first.
