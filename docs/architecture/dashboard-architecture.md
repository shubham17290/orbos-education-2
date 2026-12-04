# Orb Education — Dashboard architecture

## Reconciliation with Phase 00

The initial Phase 01 checkout at `2452a26` contained only a README, so its first checkpoint used Vite and React Router. When `main` subsequently gained Phase 00 through PR #1 (`edf67b8`), PR #2 conflicted. The resolution **integrates the dashboard into Phase 00's Next.js App Router**, rather than replacing the foundation or keeping two competing applications.

The Phase 00 report, feature boundaries, shared types, Zod environment validation, domain registry, shadcn-style primitives, local Geist fonts, semantic Tailwind tokens, Next configuration, strict TypeScript options, lint rules, and all 11 foundation tests are preserved. Vite's entry/configuration and React Router are removed. See the [resolution report](../development-reports/phase-01-conflict-resolution.md) for the merge audit.

## Structure and routing

```text
src/app/
  layout.tsx                         Phase 00 fonts, metadata, global tokens
  page.tsx                           Redirect to /dashboard
  not-found.tsx                      Global friendly not-found shell
  (dashboard)/
    layout.tsx                       Persistent shell + Suspense boundary
    dashboard/page.tsx               Seven-section dashboard composition
    courses/page.tsx                 Upcoming course workspace
    courses/[courseId]/page.tsx      Sample-course destinations
    planner/**/page.tsx              Academic Planner (Phase 03, 7 sections)
    exams/page.tsx                   Phase 00 canonical examination route
    examinations/page.tsx            Compatibility redirect to /exams
    assignments/page.tsx             Upcoming assignments
    assistant/page.tsx               Upcoming assistant; no AI service
    settings/page.tsx                Upcoming settings
    not-found.tsx                    Unknown resources within the shell
src/components/
  layout/
    dashboard-shell.tsx              Persistent navigation, header, modal state
    dashboard-context.tsx            Shared notice callback for client sections
    sidebar.tsx                      Desktop links and mobile drawer
    header.tsx                       Search, notifications, profile, appearance
    container.tsx                    Preserved Phase 00 layout primitive
  dashboard/
    dashboard-overview.tsx           Dashboard composition / notice consumer
    welcome-section.tsx              Local date, welcome, quick actions, SVG
    overview-stats.tsx                Derived illustrative statistics
    course-overview.tsx               Course cards and completion
    upcoming-activities.tsx          Academic activities
    weekly-study-chart.tsx           Accessible CSS column chart
    recent-activity.tsx               Ordered sample timeline
    academic-progress.tsx            Four academic domains
    module-states.tsx                Upcoming, sample-course and not-found UI
  ui/
    button.tsx, card.tsx, badge.tsx   Preserved Phase 00 primitives
    primitives.tsx                   Progress, headings, notices, dialogs
src/data/dashboard.ts                Typed sample records and derived values
src/lib/theme.ts                     SSR-safe theme preference subscription
src/styles.css                       Dashboard layout and visual extensions
```

Thin App Router pages compose UI. `next/link`, `usePathname`, and `useRouter` handle navigation and history; a second browser router is not mounted. Navigation derives domain paths from Phase 00's `getDomain` registry. `/exams` is canonical, while the initial Phase 01 `/examinations` URL remains a redirect. Active course-detail routes retain their parent sidebar highlight and `aria-current` state.

The four known course IDs are statically generated. Unknown IDs call Next's `notFound()` and render a safe return path with `noindex`. In a streamed response the HTTP status can remain 200 if headers were already sent; unknown top-level paths return 404. This follows Next's streaming behavior, not an application API response.

Deployment now uses **Next.js hosting**, not Vite or a standalone SPA rewrite. `npm run build` produces `.next/`; `npm run start` serves the production application. Phase 00's Cache Components, partial prefetching, and Tailwind Turbopack loader remain enabled. `allowedDevOrigins` permits Arena preview hosts without adding an application backend.

## Client/server and state boundaries

`DashboardShell` is a client boundary inside a persistent route-group layout. It owns expansion, drawer visibility, and the active feature notice. The dashboard context supplies notice callbacks to client sections; server-rendered upcoming-module pages remain simple compositions. Phase 00's Button is reused for placeholder return links, while its Card and Badge APIs remain available unchanged.

The theme store uses `useSyncExternalStore` with a deterministic light server snapshot. The browser then reads the stored choice or OS preference, avoiding `window` access during SSR and theme hydration mismatches. It synchronizes both Phase 00's `.dark` class and the dashboard's `data-theme` attribute. Only `orb-theme` is stored. Storage failures retain an in-memory preference. OS and storage changes are subscribed to.

The welcome date also uses a deterministic server fallback and a browser-local date snapshot, so cached HTML never claims an old build-time date. The shell has an explicit Suspense boundary for Next's client navigation hooks and prerendering rules.

## Design integration

Phase 00's `src/app/globals.css` remains unchanged. Dashboard surfaces, foregrounds, borders, brand, focus-adjacent UI, and muted text are bridged to its semantic tokens. Local aliases use `--dashboard-muted` and `--dashboard-border` to avoid overwriting the foundation's `--muted` surface or `--border` token. Fonts come from Phase 00's self-hosted Geist package.

The restrained four-tone illustrative charts and local academic SVG remain dashboard extensions. Shared classes cover buttons, cards, badges, progress bars, dialogs, dropdowns, inputs, headings, and upcoming states. Dark mode updates the same foundation tokens. Reduced-motion preferences are honored. No external font/image requests are needed.

## Illustrative data boundary

`src/data/dashboard.ts` centralizes the sample Alex Morgan profile, courses, upcoming activities, study week, timeline, and academic progress. Course count, task count, weekly total (18.5 hours), course completion (60%, 36%, 30%, 70%), and the equal-weight overall course average (49%) are derived.

Planning (68%), examination preparation (33%), and assignments (75%) are illustrative constants, not actual performance measurements. December 7–13, 2026 and the timeline's relative times remain fixed sample data; the welcome date alone reflects the current local date. Global demo labeling and contextual disclosures remain visible.

No API client, mutation, Server Action, Supabase integration, authentication, AI call, CRUD, or simulated academic persistence is introduced. Next's server is the framework host only; routes serve the frontend interface.

## Interactions and accessibility

- Quick actions, welcome CTA, course menus, week controls, and history action open honest future-feature notices.
- Search opens an explanatory dialog with a labeled disabled input; no query is sent.
- Notifications show an empty preview. Profile options expose the illustrative profile, Settings, appearance, and preview information.
- Course Continue links navigate to real sample-course pages.
- Radix handles modal focus trapping, Escape dismissal, and menu keyboard interactions. Controlled notices restore initiating-control focus, falling back to main content if the trigger has unmounted. The drawer restores its header trigger.
- Semantic landmarks, a skip link, heading hierarchy, named icon controls, text statuses, progress values, and visible focus are included.
- The chart's accessible description includes every day's hours and the total. All values are visible without hover.

## Responsive behavior

| Width          | Behavior                                                                  |
| -------------- | ------------------------------------------------------------------------- |
| 1440 / 1280 px | Full sidebar; four-column course/stat grids; paired lower panels          |
| 768 px         | Icon rail; two-column course/stat grids; stacked lower panels             |
| 390 px         | Modal navigation drawer; compact header; two-column cards; stacked panels |

Short desktop viewports permit sidebar scrolling and suppress the supplementary tip. No body-level horizontal-overflow hiding is used. The small banner SVG intentionally crops on narrow screens. Appearance is available through the profile menu on mobile.

## Verification

`npm run verify` retains Phase 00's typecheck → lint → unit tests → production build gate. The unit configuration includes both the 11 original tests and 5 dashboard-data tests. `npm run test:e2e` builds and exercises `next start` on port 4173 with 14 Playwright tests, including four requested widths and axe checks for light/dark/mobile/dialog accessibility. Screenshots are regenerated under `docs/screenshots/`.

The npm-distributed Chromium fallback and temporary Linux-library extraction remain test-only; no binaries enter Git. `PLAYWRIGHT_USE_BUNDLED_BROWSER=1` uses a normal installed Playwright browser instead. Format commands are scoped to dashboard additions so Phase 00 files retain their existing formatting.

Automated accessibility checks are not a substitute for human screen-reader, physical-device, Safari, or Firefox evaluation. No Phase 02 work is included.
