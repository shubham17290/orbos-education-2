# Phase 01 — Phase 00 conflict reconciliation

## Cause and resolution

**Date:** December 4, 2026

PR #2 (`arena/4eb90558-orbos-education-2`) was based on `2452a26`, when the repository contained only a README. Its Phase 01 dashboard checkpoint was `10042a4`. Meanwhile, PR #1 added the Phase 00 Next.js foundation to `main` at `edf67b8`. GitHub correctly reported PR #2 as `CONFLICTING` / `DIRTY`.

Fetched `origin/main`, read the Phase 00 development report and architecture/configuration files, and merged the base branch into the existing Phase 01 branch. No branch switching, force-push, history rewrite, or merge into `main` was performed.

The five textual conflicts were `.gitignore`, `README.md`, `package.json`, `package-lock.json`, and `tsconfig.json`. Resolving only those markers would have left two competing applications. The actual integration therefore uses Phase 00's **Next.js App Router as the sole application framework**, with the dashboard mounted in its route-group layout.

## What was preserved

- Phase 00's Next.js 16.5, React 19.3.1, Tailwind v4, self-hosted Geist fonts, Cache Components, and partial prefetching.
- Existing package versions, scripts, metadata, shadcn configuration, environment contract, and ignore rules. Added only the Phase 01 interaction/test tools and scripts.
- Strict TypeScript, including `noUncheckedIndexedAccess`, path aliases, and generated Next route types. Added a safe course-icon fallback for the stricter indexing rule.
- Next ESLint configuration and feature-boundary enforcement. Added transient test-output ignores; removed the competing ESLint configuration.
- Existing Vitest alias/environment setup and all 11 foundation tests; added the 5 dashboard tests to its include list.
- Phase 00 feature folders, public APIs, shared types, utilities, domain registry, and shared Button/Card/Badge/Container primitives.
- The Phase 00 report and its architecture/requirements documents remain historical foundation records, not overwritten Phase 01 claims.
- The seven dashboard sections, responsive behavior, sample-data disclosures, menus, dialogs, chart, and theme controls.

## Integration changes

1. Replaced Vite's HTML/client entry and configuration with thin App Router pages and a persistent `(dashboard)` layout.
2. Replaced React Router with `next/link`, `usePathname`, and `useRouter`; removed the unused router/Vite application dependencies. Vite may still appear transitively as Vitest tooling, not as the application host.
3. Added a dashboard notice context for client sections and separate server-renderable module-state components. Reused the foundation Button for placeholder navigation.
4. Made appearance and local-date reads SSR-safe. The theme now toggles both the foundation `.dark` class and the existing dashboard attribute.
5. Bridged dashboard surfaces, text, borders, typography, and primary buttons to Phase 00 tokens. Renamed colliding local muted/border variables so shared tokens are not overwritten. `src/app/globals.css` itself is unchanged.
6. Derived domain route paths from the existing registry. `/exams` is canonical; `/examinations` redirects to it.
7. Retained friendly global/resource not-found states. Unknown top-level URLs return 404. Unknown course IDs use Next's `notFound()` and `noindex`; a streamed response may retain HTTP 200 once its headers are sent.
8. Kept Next's configuration and added only the allowed development origin for Arena previews.
9. Regenerated the lockfile from the combined dependencies. The package is explicitly ESM so the browser configuration's top-level await loads consistently.
10. Changed Playwright's web server to `next start`, so browser checks exercise the actual production Next build.
11. Scoped formatting commands to dashboard additions instead of reformatting unrelated Phase 00 files.
12. Updated README/current dashboard architecture and marked the original Phase 01 report as historical where its Vite assumptions are superseded. Regenerated screenshots from the integrated application.

## Verification

Final verification covers:

| Check                  | Result                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| `npm run verify`       | PASS: strict TypeScript, ESLint, 16 unit tests, Next production build                                      |
| `npm run test:e2e`     | PASS: 14 Chromium tests against `next start`                                                               |
| Responsive widths      | PASS: 1440, 1280, 768, 390 px; no document horizontal overflow                                             |
| Navigation             | PASS: active routes, history, root redirect, `/examinations` compatibility redirect                        |
| Interactions           | PASS: sidebar, drawer/focus trap, menus, quick actions/focus restoration, course states, theme persistence |
| Runtime checks         | PASS: no console/page errors during responsive reloads                                                     |
| Accessibility          | PASS: zero axe violations in tested desktop light/dark, mobile, and dialog states                          |
| `npm run format:check` | PASS for scoped dashboard additions                                                                        |
| `npm audit`            | 0 vulnerabilities                                                                                          |
| Merge hygiene          | No unresolved paths or conflict markers; ignored build artifacts excluded                                  |

Next's retained-page/streaming behavior required the navigation test to select the visible module state rather than hidden retained routes. The unknown-course assertion checks Next's `noindex` result instead of incorrectly requiring a 404 status after streamed headers. The global unknown-path 404 is asserted separately.

The initial npm install emitted upstream ESLint plugin peer-range warnings inherited from Phase 00's ESLint 10 / Next configuration. Actual lint execution succeeds; dependency audit reports no vulnerabilities. No dependency downgrades were applied to silence upstream peer metadata.

Screenshots remain in `docs/screenshots/` and now reflect the Next/Geist/semantic-token application. Testing remains Chromium-only; physical devices, Firefox, Safari, and human screen-reader testing have not been executed.

## Scope and Git outcome

This is Phase 01 conflict reconciliation only. It adds no backend workflow, Supabase integration, authentication, AI service, CRUD, scheduling, or Phase 02 work. Next's server hosts frontend pages only.

The resolution is recorded as a merge commit on `arena/4eb90558-orbos-education-2` and pushed to that same branch. The final delivery message records the commit and GitHub's refreshed PR mergeability. PR #2 remains open for review; it is not automatically merged.
