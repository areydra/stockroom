# Stockroom

Stockroom is a frontend-only product inventory directory. Phase 1 ships the `/products`
directory: browse DummyJSON catalog products, search, filter by category, sort, paginate, switch
between table and card views, edit a product and delete a product with optimistic updates.

## Stack

- Next.js 16 (App Router, `src/proxy.ts`), React 19, strict TypeScript
- Tailwind CSS v4 with `@theme` tokens in `src/app/globals.css`
- Redux Toolkit + RTK Query (`filters`, `ui`, `api` slices under `src/store/`)
- React Hook Form + Yup (edit form, Phase 1 task 9)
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
| `npm run test:e2e`        | Playwright end-to-end tests (added after flow selection)    |
| `npm run verify:security` | Secret scan, security headers check and npm audit           |
| `npm run verify`          | lint, typecheck, format:check, test, build, verify:security |

`verify:security` boots `next start` on a free port when `SECURITY_BASE_URL` is unset and checks
the live CSP, HSTS, `X-Content-Type-Options` and `Referrer-Policy` headers plus inline-script
nonces.

## Data and API

All data comes from the public DummyJSON API (`https://dummyjson.com`) and images from
`https://cdn.dummyjson.com`. There is no backend, no authentication and no persistence: edits and
deletes are session-local RTK Query cache operations.

## Security

- `src/proxy.ts` generates a per-request nonce-based Content-Security-Policy and mirrors it on
  the response together with HSTS, `X-Content-Type-Options` and `Referrer-Policy`.
- No secrets or environment variables are required.
- `src/app/layout.tsx` sets `dynamic = "force-dynamic"` so request-time HTML carries the nonce.

## Project doc

The implementation contract for Phase 1 is `docs/specs/01-inventory-directory-and-real-time-sync.md`.
AI or human contributors should read `AGENTS.md` first.
