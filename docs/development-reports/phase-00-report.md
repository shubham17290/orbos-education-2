# Phase 00 Report — Repository & Architecture Foundation

| Field        | Value                                                     |
| ------------ | --------------------------------------------------------- |
| Project      | Orb Education (Orb OS · Project 02 · Module 01)           |
| Phase        | 00 — Repository & Architecture Foundation                 |
| Date         | 2026-12-04                                                |
| Branch       | `arena/5f853e04-orbos-education-2` (from `main` @ `2452a26`) |
| Verdict      | **PASS**                                                  |

## 1. Initial repository audit (read-only)

| Item                    | Finding                                                     |
| ----------------------- | ----------------------------------------------------------- |
| Files                   | One file: `README.md` (single line `# orbos-education-2`)   |
| Git history             | 1 commit (`2452a26 Initial commit`), clean working tree     |
| Branches                | `main`, working branch `arena/5f853e04-orbos-education-2`   |
| Dependencies            | None (no `package.json`)                                    |
| Framework / config      | None (no Next.js, TS, Tailwind, ESLint or test config)      |
| Components / tests      | None                                                        |
| Runtime available       | Node.js 22.22.3, npm 10.9.8                                 |
| Functionality to keep   | None besides the README title, which is superseded by the new README (same project) |
| Environment constraints | No network access to Google Fonts, the shadcn registry or the Playwright browser CDN; no system Chromium |

Because the repository was effectively empty, no existing configuration or user work
was overwritten. The only pre-existing file, `README.md`, was expanded.

## 2. Final architecture

Feature-based Next.js App Router application. Full details are in
[`../architecture/overview.md`](../architecture/overview.md) and
[`../architecture/folder-structure.md`](../architecture/folder-structure.md).

- `src/app` holds routing only.
- `src/features/{courses,planner,exams,assignments}` are domain modules with a public `index.ts`.
- `src/components/{ui,layout}` hold shared UI (shadcn conventions).
- `src/config` holds site metadata and the **domain registry** (single source of truth).
- `src/lib` holds `cn`, `assertNever` and the Zod-validated public env.
- `src/types` holds shared types (`Entity`, `Result`, `AppError`, `Paginated`).
- The design foundation lives in `src/app/globals.css` (semantic OKLCH tokens,
  domain accents, radius scale, light/dark).

## 3. Files created / modified

**Modified:** `README.md`

**Created:**

```
.editorconfig  .env.example  .gitignore  .nvmrc  AGENTS.md  components.json
eslint.config.mjs  next.config.ts  package.json  package-lock.json
tsconfig.json  vitest.config.mts
docs/architecture/overview.md
docs/architecture/folder-structure.md
docs/architecture/design-system.md
docs/requirements/module-scope.md
docs/development-reports/phase-00-report.md
src/app/{layout.tsx,page.tsx,not-found.tsx,icon.svg,globals.css}
src/components/ui/{button,card,badge}.tsx
src/components/layout/container.tsx
src/config/{site.ts,modules.ts,modules.test.ts}
src/features/README.md
src/features/{courses,planner,exams,assignments}/{index.ts,README.md}
src/lib/{utils.ts,utils.test.ts,env.ts,env.test.ts}
src/types/{common.ts,index.ts}
```

## 4. Dependencies

Nothing was removed (there were no prior dependencies).

**Runtime**

| Package                    | Version | Reason                                          |
| -------------------------- | ------- | ----------------------------------------------- |
| next                       | 16.5.0  | Framework                                       |
| react / react-dom          | 19.3.1  | UI runtime                                      |
| lucide-react               | ^1.87   | Icon library (stack requirement)                |
| zod                        | ^4.6    | Env validation now; schemas later (stack requirement) |
| clsx, tailwind-merge       | ^2.1 / ^3.7 | `cn()` helper (shadcn/ui requirement)       |
| class-variance-authority   | ^0.7    | Component variants (shadcn/ui requirement)      |
| @radix-ui/react-slot       | ^1.5    | `asChild` composition (shadcn Button/Badge)     |
| geist                      | ^1.9    | Self-hosted fonts; avoids the build-time Google Fonts fetch |

**Development**

| Package                         | Reason                         |
| ------------------------------- | ------------------------------ |
| typescript ^5.9, @types/node ^22, @types/react ^19, @types/react-dom ^19 | Type checking |
| eslint ^10, eslint-config-next 16.5.0 | Linting                  |
| tailwindcss ^4.3.5, @tailwindcss/turbopack ^4.3.5 | Styling via the official Turbopack loader |
| vitest ^5.1                     | Unit tests                     |

**Deliberately deferred** (in the stack, but nothing uses them yet):
`@supabase/supabase-js`, `@supabase/ssr`, `react-hook-form`,
`@hookform/resolvers`, `@playwright/test`, `@testing-library/react`, `jsdom`,
`next-themes`.

## 5. Configuration changes

- `next.config.ts`: `reactStrictMode`, `poweredByHeader: false`,
  `cacheComponents` + `partialPrefetching` (16.5 recommended defaults),
  Tailwind Turbopack loader, and a documented `basePath` hook for Orb OS.
- `tsconfig.json`: strict mode plus `noUncheckedIndexedAccess`,
  `noImplicitOverride`, `noFallthroughCasesInSwitch` and
  `forceConsistentCasingInFileNames`; target ES2022; `@/*` alias.
- `eslint.config.mjs`: Next core-web-vitals and TypeScript configs,
  `consistent-type-imports`, an unused-vars underscore convention, and a
  **feature-boundary rule** that blocks `@/features/*/*` deep imports.
- `vitest.config.mts`: node environment, `@` alias, colocated `*.test.ts(x)`.
- `components.json`: shadcn/ui (new-york, RSC, CSS variables, lucide, Tailwind v4).
- `.gitignore`: Next/Node defaults, env files (with `!.env.example`),
  Playwright/coverage artefacts, Supabase temp folders, editor folders.
- `package.json` scripts: `dev`, `build`, `start`, `lint`, `typecheck`
  (`next typegen && tsc --noEmit`), `test`, `test:watch` and `verify`.

## 6. Verification results

All commands were executed in the sandbox on 2026-12-04, starting from a clean `.next`.

| Check                          | Command              | Result |
| ------------------------------ | -------------------- | ------ |
| TypeScript                     | `npm run typecheck`  | ✅ PASS, 0 errors |
| ESLint                         | `npm run lint`       | ✅ PASS, 23 files, 0 errors, 0 warnings |
| Unit tests                     | `npm test`           | ✅ PASS, 3 files, 11 tests |
| Production build               | `npm run build`      | ✅ PASS: `/`, `/_not-found`, `/icon.svg` prerendered static |
| Full gate                      | `npm run verify`     | ✅ PASS (exit 0) |
| Security audit                 | `npm audit`          | ✅ 0 vulnerabilities |
| Boundary rule                  | ESLint on a probe file importing `@/features/courses/index` | ✅ Rejected as expected (probe removed) |
| Runtime smoke test             | `next start` + curl  | ✅ `/` → 200 (title "Orb Education", all 4 domains rendered), `/missing` → 404, `/icon.svg` → 200 |
| CSS output                     | Inspected the built CSS | ✅ Token utilities (`bg-primary`, `text-domain-exams`, `.dark`) and Geist fonts emitted |

Existing tests: none existed before this phase.

## 7. Known issues / limitations

1. **Playwright not installed.** Its browser binaries cannot be downloaded in
   this sandbox, and no user flows exist yet. The e2e strategy is documented;
   install it when the first flow is built.
2. **shadcn primitives added by hand.** The shadcn registry is not reachable from
   the sandbox. `button`, `card` and `badge` were written to match shadcn
   new-york (Tailwind v4) conventions. Future components can use
   `npx shadcn@latest add` with the committed `components.json`.
3. **No theme switcher.** Dark tokens are ready (`.dark` class), but nothing
   toggles them yet. This is intentional for Phase 00.
4. `npm ls` lists `@emnapi/runtime`, `@img/sharp-wasm32` and `tslib` as
   "extraneous". They are optional platform packages pulled in by Next's image
   tooling, are not declared by the project, and are harmless.
5. Running `next dev` re-adds its `AGENTS.md` block. The file is committed to
   keep the tree clean, with project rules appended below the Next.js block.

## 8. Recommended next phase

**Phase 01 — Data Model & Application Shell.** Proposed scope, pending approval:

1. Resolve the open questions in `docs/requirements/module-scope.md`
   (Orb OS hosting, shared Supabase identity).
2. Domain data model: an ERD and Zod schemas for the core entities of all four
   domains, plus SQL migrations with RLS (`supabase/migrations`).
3. Supabase integration layer (`src/lib/supabase`, `env.server.ts`, `proxy.ts`
   session refresh) and repository interfaces per feature.
4. Authenticated `(workspace)` route group with the app shell (navigation
   derived from the domain registry) and a theme switcher.
5. Testing additions: Testing Library + jsdom for components, and a Playwright
   setup in CI.
