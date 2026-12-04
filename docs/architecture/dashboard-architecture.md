# Orb Education — Dashboard architecture

## Scope and foundation

Phase 01 is a standalone, frontend-only application. The initial checkout contained only a 20-byte README and the initial commit. There was no Phase 00 report, source tree, dependency manifest, configuration, or design foundation to reuse. No existing implementation was replaced.

React 19, strict TypeScript, and Vite provide the smallest practical foundation for this phase. React Router provides client-side routes; no Next.js/server framework was introduced because none existed. Lucide supplies consistent icons. Radix Dialog and Dropdown Menu handle modal semantics, focus trapping, Escape dismissal, and keyboard menu navigation. There are no backend, Supabase, authentication, AI, or remote-data dependencies.

## Structure

```text
src/
  main.tsx                         React entry and browser router
  styles.css                       Tokens, shared controls, layout, themes, breakpoints
  data/dashboard.ts                Typed illustrative data and derived metrics
  components/
    layout/
      dashboard-shell.tsx          Shell state, route composition, upcoming module states
      sidebar.tsx                  Desktop navigation and accessible mobile drawer
      header.tsx                   Breadcrumb, search, appearance, notifications, profile
    dashboard/
      welcome-section.tsx          Welcome, local date, SVG artwork, quick actions
      overview-stats.tsx            Four consistently styled summary cards
      course-overview.tsx          Course cards and accessible progress
      upcoming-activities.tsx      Academic schedule previews
      weekly-study-chart.tsx       Responsive CSS column chart
      recent-activity.tsx          Ordered activity timeline
      academic-progress.tsx        Four-domain progress overview
    ui/
      primitives.tsx               ProgressBar, SectionHeading, TextAction, FeatureDialog
```

## Routes

| Route                | Behavior                                                                             |
| -------------------- | ------------------------------------------------------------------------------------ |
| `/`                  | Replaces history entry with `/dashboard`                                             |
| `/dashboard`         | Complete seven-section overview                                                      |
| `/courses`           | Explicit upcoming course-workspace state                                             |
| `/courses/:courseId` | Known sample course: frontend-only learning placeholder; unknown ID: not-found state |
| `/planner`           | Upcoming Study Planner state                                                         |
| `/examinations`      | Upcoming Examinations state                                                          |
| `/assignments`       | Upcoming Assignments state                                                           |
| `/assistant`         | Upcoming AI Study Assistant state; explicitly no connected AI service                |
| `/settings`          | Upcoming Settings state; appearance is available from the header/profile menu        |
| Any other route      | Friendly not-found view with return link                                             |

`NavLink` provides active styling and `aria-current="page"`, including the parent course link for course-detail placeholders. Page titles and breadcrumbs follow the route. The browser's back/forward history works normally.

Production static hosting **must rewrite non-asset routes to `index.html`** for direct navigation and reloads. Vite's development and preview servers already provide this fallback. The production build is the `dist/` directory; `vite preview` is a local verification server, not a production hosting service.

## Data boundary

`src/data/dashboard.ts` contains the sample profile, navigation metadata, courses, activities, recent timeline, weekly study hours, and domain progress. Course progress, course count, task count, weekly total (18.5 hours), and overall course progress (49%, equal-weight course average) are derived rather than independently duplicated.

The four course completions are 60%, 36%, 30%, and 70%. Domain planning (68%), exam preparation (33%), and assignment (75%) figures are illustrative constants, **not actual performance measurements**. The period is deliberately fixed at December 7–13, 2026, while the welcome date uses the browser's current local date. Relative recent-event times are static sample copy, not a running activity feed.

A persistent demo-data notice appears on every route. Profile menus, course placeholders, dialogs, and notifications reinforce that no real student account or live records are present. There is no API client, mutation, request handler, or simulated record persistence.

## State and interactions

The shell owns sidebar expansion, mobile drawer visibility, theme, and the active feature notice. Components receive callbacks instead of duplicating modal state.

- Quick actions and the welcome CTA open explicitly future-facing dialogs. No forms submit records.
- Course cards navigate to real placeholder routes; their overflow menus explain the sample course.
- Course/planner links navigate to prepared module routes.
- Search opens an explanatory dialog with a labeled, disabled search field. No query is accepted or sent.
- Notifications open an honest empty preview, not fabricated notifications.
- The profile menu exposes the sample profile, Settings route, appearance switch, and preview explanation.
- Weekly previous/next buttons explain that only one sample week exists; they do not fabricate other weeks.
- Recent activity's View all explains the future history feature.
- Theme initially follows the OS unless a choice is stored; toggling stores only `orb-theme` in local storage. Storage failure is handled gracefully.
- Theme is available on mobile through the profile menu. Sidebar collapse is session-only, not persisted.

## Visual system

The visual direction is an editorial, sage-accented workspace: off-white canvas, quiet white cards, thin borders, restrained shadows, compact UI typography, and one serif welcome headline. The educational artwork is a small local inline SVG, not a remote asset. The application has no external font or image requests.

CSS custom properties define surfaces, text, secondary text, borders, semantic accent palettes, banner colors, and sidebar width. Decorative icon/bar tones are separated from accessible foreground colors. Shared classes cover primary/secondary buttons, cards/panels, badges, navigation, progress bars, dropdowns, dialogs, input fields, section headings, and empty states.

Dark appearance overrides the same tokens and accents without an additional theme dependency. Interactions use brief color/opacity transitions and honor `prefers-reduced-motion`.

## Responsive behavior

- **1440 / 1280 px:** persistent full sidebar; four statistics and four course cards; lower panels in two columns. Manual sidebar collapse expands the content area.
- **768 px:** compact icon rail, two-column statistics and courses, single-column lower panels, and stacked welcome date. Icon destinations retain accessible names and titles.
- **390 px:** full sidebar replaced with a modal navigation drawer; compact header; two-column statistics/courses; single-column lower panels. Secondary metadata wraps where necessary.
- Desktop widths above 1500 px receive additional breathing room, with a maximum content width.
- Short desktop viewports allow the sidebar to scroll and hide the supplementary tip card.

There is no overflow-hiding workaround on the body. Layout verification asserts document width does not exceed the viewport at the four requested sizes. The small SVG intentionally crops inside the banner on narrow screens.

## Accessibility

Semantic landmarks, one page-level heading, hierarchical section/card headings, a skip link, accessible icon-button names, text statuses, progressbar values, and visible keyboard focus are provided. The CSS chart has a single accessible graphic name containing every day's hours and the total; its duplicate visual marks are hidden from assistive technology. No hover-only tooltip is required to access values.

Radix handles drawer/dialog focus trapping and dropdown keyboard operation. Controlled feature dialogs explicitly restore focus to their initiating control; if that control was a removed menu item, focus falls back to main content. The mobile drawer restores focus to its header trigger. Automated axe checks cover desktop light/dark, mobile light, and an action dialog. These do not replace human screen-reader or cross-browser evaluation.

## Verification and maintenance

- `npm run typecheck`: strict TypeScript, including test/config files.
- `npm run lint`: ESLint, TypeScript rules, hooks checks.
- `npm test`: centralized-data unit tests using Vitest.
- `npm run test:e2e`: builds production assets, then tests them with Playwright and Vite preview.
- `npm run format:check`: repository formatting.
- `npm audit`: dependency advisory check.

The Playwright configuration defaults to npm-distributed Chromium because browser CDN access is unavailable in this environment. Its packaged Linux shared libraries are unpacked into a temporary directory when needed; binaries never enter Git. On a normal environment with Playwright browsers installed, use `PLAYWRIGHT_USE_BUNDLED_BROWSER=1 npm run test:e2e`. Browser tests generate the requested evidence in `docs/screenshots/`; traces and transient output are ignored.
