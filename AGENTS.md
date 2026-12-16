# AGENTS.md

This repository follows the **Frontend Code Convention (React + Next.js Web)**
(`conventions/frontend-web`, gbrain) together with the project specification in
`docs/specs/01-inventory-directory-and-real-time-sync.md`. Where the spec records an
owner-approved override, the spec wins.

## Gates

Run before reporting any task:

```bash
npm run lint && npm run typecheck && npm run format:check && npm run test && npm run build && npm run verify:security
```

`npm run verify` chains exactly those six commands. A task is not done until every command passes.

## Owner-approved overrides (spec section 13)

| Override                                                                                                                                                                                                                                                                   | Replaces                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Redux Toolkit + RTK Query on the client; the `filters` slice owns `search`, `category`, `sort`, `page`, the `ui` slice owns `viewMode`, and the RTK Query cache lives in the same store                                                                                    | Convention `components-and-state` state management and `data-fetching` server-first rules            |
| 3-way sync (C3C): Redux `filters` is the source of truth after URL hydration; the URL is a bidirectional mirror; RTK Query args/cache key derive from Redux filters                                                                                                        | Flow doc fixed decision that the URL is the single source of truth and filters are not kept in Redux |
| RTK Query cache lives in `src/store/api/` instead of `queries/`                                                                                                                                                                                                            | Convention `data-fetching` example layout                                                            |
| Contrast exception C1B: keep the exact design hexes for text pairs that fail WCAG AA normal-text contrast (`#8F8F99` text on white/sunken/canvas, `#D4441C` on `#FDEDE7`, `#1B7F4B` on `#E3F5EA`). Do not darken tokens. Axe excludes only the affected contrast selectors | Convention `routing-errors-and-a11y` contrast rule                                                   |

## Project-specific rules

- No `any`, no non-null assertions. `strict`, `noImplicitAny`, `noUncheckedIndexedAccess`,
  `noImplicitOverride` are on.
- Palette tokens only in JSX; no raw hex colours in `className` (enforced by ESLint).
- Routes may not import another route's private folders (enforced by ESLint about `@/app/*/\*\*/_*`).
- One component per file: every `.tsx` component file exports exactly one React component;
  additional components (including skeletons) get their own PascalCase `.tsx` file; non-component
  helpers may share the file. Orchestration lives in `_hooks/` custom hooks, pure derivations in
  `_lib/` (gbrain `conventions/frontend-web/structure-and-naming` and `components-and-state`).
- The Phase 1 scope has no `/products/new` route, no draft save/resume, no Topbar "New product"
  button, no backend, no authentication, no persistence.
- Where the design file (`Stockroom.figcraft`) and the spec disagree, the spec governs logic,
  data and dynamic values; the figcraft file governs UI styling and layout measurements.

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
