# Phase 03 — Academic Planning & Study Schedule Management

**Project:** Orb Education (Orb OS · Project 02 · Module 01)
**Scope:** frontend-only academic planning that builds on Phase 02 Course
Management. It includes no backend, database, Supabase, API, AI, external
calendar sync, Examination Preparation or Assignment Management.
**Base:** `cd144c8` on `main` (Phase 02, PR #3 merged)
**Verdict:** ✅ PASS. All seven planner sections are implemented, integrated
with the existing course store, and every verification gate passed (results
in §4).

## 1. Audit summary (before implementation)

- **Repository state:** clean working tree at `cd144c8`. Baseline
  `npm run verify` exited 0 (66/66 unit tests, build OK), and the Playwright
  baseline was 28/28.
- **Phase 01** provided `DashboardShell`, the sidebar with a **Study Planner**
  item pointing at a `/planner` placeholder, the visual system in
  `src/styles.css`, and the Playwright + axe suite.
- **Phase 02** provided the `courses` feature, which has a normalized
  `CoursesProvider` store (courses → sections → topics → resources), a pure
  reducer, react-hook-form + Zod forms, Radix dialogs, a confirm dialog, a
  toast region and sample data. `CoursesProvider` was mounted in
  `courses/layout.tsx`, so course state existed only under `/courses`.
- **Reusable pieces found:** Radix Dialog/Tabs, the course feature's form
  field, confirm dialog, empty state, session note and toast region. There
  was no calendar or chart component and no date or chart library; Phase 01's
  weekly chart is hand-rolled CSS.
- **Gap identified:** Phase 02 has no "subject" concept, so a course section
  is the closest equivalent. Planner subjects were therefore designed as thin
  records that **reference** a course or section (see §3).

## 2. What was built

| Route                 | Highlights |
| --------------------- | ---------- |
| `/planner` Overview   | Header with "Academic Planner", subtitle, today's date, **Add Study Session** and **Add Academic Event**. Four derived stat cards with descriptions. Today's Schedule with Start / Complete / Edit / Cancel (and Reopen). Upcoming events and milestones (14 days, colour-coded by type). Weekly summary with planned, completed, remaining and completion %, plus a daily planned-vs-completed chart. |
| `/planner/calendar`   | Month, week and day views, Prev/Today/Next, today highlight, type filters with counts, selected-day panel with create shortcuts, details → edit → delete (with confirmation), upcoming list grouped by day. |
| `/planner/sessions`   | Upcoming sessions, a "Not yet recorded" list of past planned sessions, and the timer panel. Create, edit, delete, start, complete (completion record dialog), skip and reopen. History table filtered by date range, subject and status. |
| `/planner/subjects`   | Six sample subjects (Engineering Mathematics, OS, DBMS, CN, DSA, TOC). CRUD, course or section association, progress from Phase 02 topics, and target date. The details dialog lists the course topics with completion toggles and related sessions. |
| `/planner/schedule`   | Mon–Sun columns, week navigation, sessions with subject labels and times, daily planned hours, completed indicators, overlap flags, open (unscheduled) time per day, and add/edit/remove. |
| `/planner/milestones` | CRUD, status updates (Not Started / In Progress / Completed / Delayed), completion date, filters (All, Upcoming, Overdue and each status), details. |
| `/planner/progress`   | Totals (planned and completed hours and sessions, completed, skipped, average duration), daily and weekly activity, planned vs completed, subject distribution, consistency heat-map with streak, and trend. Labelled illustrative while sample data is present. |

**Dashboard integration (Phase 01):** the "Let’s plan your day" banner is now
a link to `/planner`. The **Plan Study Session** quick action opens the
planner's real session form instead of the previous "coming soon" notice.

### Timer

The timer supports start, pause, resume, stop (into a completion record) and
discard. Elapsed time is computed from timestamps, and the display interval
runs only while the timer is running and is cleaned up on pause and unmount.
**Limitation, stated in the UI:** it counts only while the app is open in the
tab and is lost on reload. It is not a background service.

## 3. Architecture

See [`academic-planner.md`](../architecture/academic-planner.md),
[`study-session-data-model.md`](../architecture/study-session-data-model.md)
and [`academic-calendar.md`](../architecture/academic-calendar.md). In brief:

- `src/features/planner/{types,schemas,lib,data,state,hooks,components,tests}`.
  This follows the Phase 02 conventions: `lib/` holds the logic and `state/`
  holds the store, in place of the spec's `services/` and `utils/`. The only
  public API is `index.ts`.
- **One pure reducer** for sessions, events, subjects, milestones and the
  timer. `usePlanner()` exposes validated commands. Every statistic, chart,
  overlap, open-time value, overdue flag and subject progress figure is
  derived and never stored.
- **Calendar and weekly schedule share the same `sessions` array.** Neither
  view keeps a separate copy.
- `CoursesProvider` and `PlannerProvider` are now mounted in
  `(dashboard)/layout.tsx`, and `courses/layout.tsx` was removed. There is
  still exactly one course store, and it now lasts across the dashboard,
  courses and planner.

### Course integration (Course → Subject → Topic → Session)

- Subjects reference `courseId` and, optionally, `sectionId`. Sessions
  reference `subjectId`, `courseId` and an optional `topicId`. Events and
  milestones reference a course and/or subject.
- No course, topic title or topic status is copied. Subject progress is
  computed from Phase 02 topic completion by the adapter
  `getSubjectProgress`, using a section's topics, a whole course's topics,
  manual counts, or reporting `missing` when the course or section is gone.
- Completing a session can also complete its topic in My Courses (opt-in
  checkbox). Course names across the planner link to `/courses/[courseId]`.
- `@/features/courses` now also exports its shared UI primitives
  (`ConfirmDialog`, `FeatureFormDialog`, `FormField`, `EmptyState`,
  `SessionNote`) and the category constants, so the planner reuses them
  instead of duplicating them.

## 4. Verification results

All results come from commands run in this phase:

| Gate | Command | Result |
| ---- | ------- | ------ |
| TypeScript | `npx next typegen && npx tsc --noEmit` | ✅ clean |
| ESLint | `npx eslint src tests` | ✅ clean |
| Formatting | `npm run format:check` (planner glob added) | ✅ all files formatted |
| Full gate | `npm run verify` (typecheck + lint + unit + build) | ✅ exit 0 |
| Unit tests | Vitest | ✅ **139/139** in 15 files (66 existing + 73 new) |
| Build | `next build` | ✅ 26 static pages (20 before; 6 new planner routes) |
| E2E | `npx playwright test` | ✅ **38/38** (14 courses + 14 dashboard + 10 planner) |

### Unit tests added (`src/features/planner/tests/`, 73)

| File | Tests | Covers |
| ---- | ----- | ------ |
| `dates.test.ts` | 12 | validity, add days and months (month-end clamp, leap years), Monday weeks, month grid, minutes, formatting, relative days |
| `sessions.test.ts` | 11 | planned duration, overlaps (back-to-back, skipped ignored), overlap map, lanes, open time, timer elapsed |
| `schemas.test.ts` | 17 | blank titles, invalid dates and times, end ≤ start, topic without course, completion record, event date and time rules, subject counts, milestone completion date |
| `planner-reducer.test.ts` | 12 | create/update/delete, start → complete (record and rounding), invalid completion rejected, skip and reopen, timer lifecycle and clearing, events, subject delete detaches links, milestone completedDate |
| `analytics.test.ts` | 13 | summary totals, daily and weekly activity, distribution, consistency and streak, calendar items (multi-day), agenda, overview stats, milestone filters (overdue and upcoming) |
| `course-integration.test.ts` | 8 | every sample reference resolves against the Phase 02 sample; no topic data copied; subject progress follows course-store topic completion; missing course/section handled |

### E2E tests added (`tests/planner.spec.ts`, 10)

1. Overview: header, derived stats, today's sessions, upcoming events, weekly chart, active nav.
2. Today's actions update immediately; completing a session with "also mark topic" updates the subject progress and the **My Courses** completed-topic count.
3. Session creation: validation errors, live duration, overlap warning (not blocking), new session appears on the overview, calendar and schedule.
4. Calendar: month, week and day navigation and titles, type filters, create with validation, details, edit, delete with confirmation.
5. Weekly schedule: week navigation, overlaps, daily totals, shared data with Study Sessions.
6. Timer: start, pause, resume and stop, leading to a completion record.
7. History filters, subjects with course topics, related sessions, milestone status, overdue filter and progress analytics.
8. axe (WCAG 2 A/AA, 2.1 AA, 2.2 AA) on all seven sections plus the session dialog.
9. No horizontal overflow at 1440, 1280, 768 and 390 px on all seven sections; dialog fits within 390 px; no network writes.
10. Screenshots → `docs/screenshots/planner-*.png`.

### Existing tests that changed (with justification)

- `tests/dashboard.spec.ts`: the quick-actions test now expects **Plan Study
  Session** to open the real "Add a study session" dialog, because the
  previous "coming soon" notice would now be misleading. The sidebar test
  expects the `/planner` heading to be "Academic Planner". The "Let’s plan
  your day" notice check was replaced with a check that the banner navigates
  to `/planner` and back.
- `src/config/modules.test.ts`: the planner module status changed from
  `planned` to `in-progress`.

### Bugs found and fixed during verification

- The chart's `sr-only` table caused horizontal overflow on mobile. Fixed by
  wrapping it in a `div.sr-only`.
- **Colour contrast (axe):** light-theme type colours (deadline, revision,
  project, general and milestone) were below 4.5:1 on tinted backgrounds.
  All seven were darkened; each now measures ≥ 4.6:1 on the strongest (22%)
  tint, and the dark palette already passed.
- **Target size (axe, WCAG 2.2):** month-view chips, "+N more" buttons and
  short subject-name buttons were under 24 px. They now have a minimum
  height and width of 24 px.
- `react-hooks/set-state-in-effect` violations in the clock hook, the seeding
  logic and the session form were fixed by computing values during render
  instead of inside effects.

## 5. Responsive results

E2E checks for horizontal overflow on all seven sections at 1440, 1280, 768
and 390 px, and all pass. At mobile widths, the month grid switches to dot
indicators with a selected-day list, filter chips scroll horizontally, the
week view and the schedule stack by day, session rows reflow into a
single column, the history table scrolls inside its own container, and
dialogs fit the viewport. Screenshots:
`docs/screenshots/planner-{overview,calendar,weekly-schedule,progress}-1440.png`,
`planner-calendar-390.png` and `planner-session-dialog-390.png`.

## 6. Files

**New:**

- `src/features/planner/**`: types, constants, schemas, `lib/` (7 modules),
  sample data, reducer/context/provider, `use-now` hook, 20 components,
  `planner.css` and 6 unit-test files (≈ 10.3 k lines including tests).
- `src/app/(dashboard)/planner/{calendar,sessions,subjects,schedule,milestones,progress}/page.tsx`.
- `tests/planner.spec.ts`.
- `docs/architecture/{academic-planner,study-session-data-model,academic-calendar}.md`
  and this report.
- `docs/screenshots/planner-*.png` (6).

**Modified:**

- `src/app/(dashboard)/layout.tsx` (providers) and `planner/page.tsx`
  (overview).
- `src/components/layout/dashboard-shell.tsx` (title for `/planner/*`).
- `src/components/dashboard/welcome-section.tsx` and `src/styles.css`
  (`a.banner-link`).
- `src/features/courses/index.ts` (public exports), `src/features/planner/index.ts`
  and `src/features/planner/README.md`.
- `src/config/modules.ts` and `modules.test.ts`.
- `tests/dashboard.spec.ts`.
- `package.json` (planner path added to the `format` / `format:check` globs).
- `docs/architecture/dashboard-architecture.md` (route line).

**Removed:** `src/app/(dashboard)/courses/layout.tsx`. Its provider moved up to
the dashboard layout.

**No dependencies were added.**

## 7. Known limitations

- **In-memory only.** All planner and course changes last only for the
  browser session. Reloading restores the illustrative sample. Persistence
  needs a backend phase.
- The timer is foreground-only (see §2) and handles one session at a time.
- Sessions cannot cross midnight. There are no recurring sessions, reminders,
  notifications or external calendar import/export.
- Examination and assignment-deadline **events** are calendar entries only.
  Examination Preparation and Assignment Management are later phases.
- Sample data is regenerated around today's date on each load and is
  labelled illustrative in the UI.
- `src/config/site.ts` and two other `src/config` files have pre-existing
  Prettier drift outside the format glob. They were left untouched.

## 8. Recommended next phase (requires explicit approval)

Phase 04 — Examination Preparation. It would build on planner events of type
Examination and on revision sessions, with no backend until a persistence
phase is approved.
