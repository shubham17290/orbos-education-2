# Phase 02 — Learning & Course Management System

**Project:** Orb Education (Orb OS · Project 02 · Module 01)
**Scope:** frontend-only course management. No backend, database, Supabase,
API, AI, Planner, Exams or Assignments work.
**Base:** `338b54c` (Phase 01, PR #2 head) on top of Phase 00 (`edf67b8` on `main`)
**Verdict:** ✅ PASS. All required workflows are implemented and every
verification gate passed (results below).

## 1. Audit summary (before implementation)

- **Phase 00** provided Next.js 16.5 (App Router, Turbopack, `cacheComponents`),
  TypeScript strict mode, Tailwind v4 tokens, `Entity`/`Result`/`AppError`
  types, the domain registry (`src/config/modules.ts`), an empty feature
  boundary `src/features/courses/index.ts`, and the ESLint rule that blocks
  deep `@/features/*/*` imports.
- **Phase 01** (PR #2, fast-forwarded locally) provided the Education
  Dashboard, `DashboardShell`, the visual system in `src/styles.css`, Radix
  Dialog/Dropdown usage, the Playwright + axe suite (14 tests), and
  illustrative data in `src/data/dashboard.ts`. `/courses` showed an
  "upcoming" placeholder and `/courses/[id]` showed an "ILLUSTRATIVE COURSE"
  placeholder.
- **Baseline before any change:** `npm run verify` exited 0 (16/16 unit
  tests) and Playwright passed 14/14.

## 2. What was built

### `/courses` — course overview

- Header with the eyebrow, "My Courses" title, subtitle, search box and
  **Add New Course** button.
- Session disclosure: "Changes are kept in memory for this browser session
  only… nothing is saved permanently."
- Stats: Total, Active, Completed, and Overall Learning Progress
  (topic-weighted, 48% for the sample data).
- Filters:
  - category chips with live counts for all 7 required categories
  - a status select (the default excludes archived courses; "Archived" shows
    them)
  - a grid/list toggle
  - a result count announced politely
- Course cards show:
  - visual, category, status badge and title (linked)
  - description
  - section, topic and completed counts
  - progress bar and percentage ("No topics yet" when there are none)
  - last studied date and topic
  - **Continue learning** (to `#curriculum`) and a management menu (view,
    edit, archive/restore, delete with confirmation)
- List view: compact rows with the same information and actions.
- Empty states: an empty library, no filter matches (with **Clear filters**),
  and no archived courses.
- Recent learning activity across all courses. Sample entries are labelled.

### Course form (create and edit)

- Fields:
  - title, description and category
  - optional instructor or source
  - visual selection: 4 colour swatches and 9 icon presets as radio groups,
    with a live preview
  - start date and target completion date
  - status (Not Started, In Progress, Completed, Archived)
- Validation uses Zod with react-hook-form: title 3–120 characters, real
  calendar dates, target date ≥ start date, enum checks. Errors are inline and
  announced.
- A single shared dialog is used from the overview, the card menus and the
  detail header.

### `/courses/[courseId]` — course detail

- Header shows the back link, visual, category, status, title, description,
  instructor, **Edit course** button and management menu.
- Info strip shows overall progress, start and target dates, and the
  section, topic and completed-topic counts.
- Archived courses show a banner with **Restore course**, and their
  curriculum is read-only.
- Tabs (Radix, hash-linked):
  - **Overview:**
    - next recommended topic, with Start / Mark completed / View curriculum
    - learning statistics, including estimated time remaining
    - per-section completion bars
    - recent activity
  - **Curriculum:**
    - collapsible sections, with expand all and collapse all
    - section add, edit, delete and move up/down
    - topic add and edit (title, description, section, duration, status)
    - topic delete, mark complete/incomplete (checkbox), mark in progress,
      move up/down, and add resource to the topic
  - **Resources:**
    - a type filter with counts
    - add, edit and delete
    - an optional topic association
    - safe external links
  - **Learning Activity:** the full course history, with Sample and This
    session labels.
- Unknown ids show an in-page not-found state with an `h1`, a link back, and
  `noindex`.

### Progress

- Course % = completed ÷ total × 100, rounded and clamped. Zero topics gives
  0% with `hasTopics: false`.
- Section % uses the same formula.
- Progress is derived on every render and never stored, so it updates the
  moment a topic changes.
- The course status follows the curriculum: it moves to Completed when the
  last topic is done and back to In Progress when a topic is reopened or
  added. Archived courses are never changed automatically.

## 3. Architecture

See [`docs/architecture/course-management.md`](../architecture/course-management.md)
and [`docs/architecture/course-data-model.md`](../architecture/course-data-model.md).

- Normalized in-memory store with `useReducer` in `CoursesProvider`, mounted
  in `courses/layout.tsx`.
- The reducer is pure. Ids and timestamps come from the caller.
- CRUD methods return `Result<{ id }, AppError>`.
- Cascades:
  - deleting a course removes all of its children
  - deleting a section removes its topics, but its resources are kept at
    course level
  - deleting a topic keeps its resources at course level
- App code imports only `@/features/courses`, as the ESLint boundary
  requires.

## 4. Verification results

All commands were run in this session on the final tree.

| Gate                       | Command                    | Result                                                    |
| -------------------------- | -------------------------- | --------------------------------------------------------- |
| Formatting                 | `npm run format:check`     | ✅ "All matched files use Prettier code style!"            |
| TypeScript                 | `npm run typecheck` (in verify) | ✅ 0 errors                                          |
| ESLint                     | `npm run lint` (in verify) | ✅ 0 errors, 0 warnings                                    |
| Unit tests                 | `npm run test` (in verify) | ✅ **66 / 66** (9 files; 16 baseline + 1 registry + 49 courses) |
| Production build           | `npm run build` (in verify)| ✅ 20 static pages; `/courses` static; 7 course pages prerendered, other ids partial prerender |
| E2E + accessibility        | `npm run test:e2e`         | ✅ **28 / 28** (14 dashboard + 14 courses)                 |

### Unit tests added (`src/features/courses/tests/`)

| File                      | Tests | Covers                                                                                           |
| ------------------------- | ----- | ------------------------------------------------------------------------------------------------ |
| `progress.test.ts`        | 13    | formula, rounding, clamping, zero topics, section progress, completed sections, library stats, next topic, derived status |
| `schemas.test.ts`         | 10    | course, section, topic and resource validation; date order; duration bounds; safe URL / scheme rejection |
| `filters.test.ts`         | 7     | archived hidden by default, status, category, search, combined filters, counts                   |
| `courses-reducer.test.ts` | 16    | course, section, topic and resource CRUD; cascades; resource retention; auto status; reorder; invalid refs |
| `sample-data.test.ts`     | 3     | sync with the Phase 01 dashboard, referential integrity, fresh copies                           |

### E2E tests added (`tests/courses.spec.ts`)

1–4. Responsive overview, detail and curriculum at 1440, 1280, 768 and
390 px: no horizontal overflow, no console errors, screenshots.
5. Derived stats (6 / 4 / 1 / 48%), the session note, and Sample labels.
6. Search, category chips, status filter, the empty state with
Clear filters, and list view.
7. Create a course (with validation errors first), then edit, archive,
restore, cancel delete, and delete.
8. Curriculum: add a section and topic (with validation), complete a topic
(9% and 100% section), reopen it (0%), collapse and expand, check the
activity log, and delete the topic and section with confirmation.
9. Next recommended topic advances. Completing the final topics marks the
course Completed and logs "Course completed".
10. Resources: `javascript:` is rejected for both link and book types, a
plain-text reference renders without a link, external links use
`target=_blank` and `rel="noopener noreferrer"`, and the type filter and
delete work.
11. State persists across client navigation and resets on reload, which
proves there is no hidden persistence.
12. Unknown ids show the not-found state with `noindex`.
13. CRUD performs zero non-GET or off-origin requests.
14. Axe (WCAG 2.0/2.1/2.2 A and AA) on the overview, the open dialog (focus
returns to its trigger), all 4 detail tabs, and the dark theme.

### Existing tests that changed (with justification)

`tests/dashboard.spec.ts` has 3 assertions updated. They described Phase 01
placeholders that this phase was asked to replace:

1. **Sidebar navigation test.** `/courses` now asserts the "My Courses"
   `h1` instead of "COMING IN A FUTURE PHASE". Every other module keeps the
   original assertion.
2. **Course destinations test.** Each dashboard "Continue learning" link now
   asserts the real course page: matching `h1`, completed-topic count equal
   to the dashboard's value, and the session disclosure. Previously it
   checked for "ILLUSTRATIVE COURSE".
3. **Unknown course id.** `/courses/unknown` still asserts `noindex`, and now
   expects "We couldn’t find that course". The generic not-found heading is
   still asserted on `/unknown-page`, and the `/unknown` → 404 check is
   unchanged.

`src/config/modules.test.ts` gained one test, because the courses domain
status moved from `planned` to `in-progress`.

### Bugs found and fixed during verification

- **Duplicate id.** The detail page `h1` used `id="course-title"`, the same id
  as the course form's title input, so the label pointed at the heading and
  the input had no accessible name. Renamed the heading id to
  `course-detail-title`. This was found by E2E.
- **Over-eager URL detection.** The plain reference "Notes: page 4" was
  rejected as a URL scheme. Detection now requires `scheme://`, a
  script-capable scheme, or `www.`.
- **Tabs at 390 px.** The tab strip hid "Learning Activity" behind horizontal
  scroll. Tabs now wrap at ≤480 px.

## 5. Responsive results

Screenshots are in `docs/screenshots/`:

- `courses-{1440,1280,768,390}.png`
- `course-detail-{1440,1280,768,390}.png`
- `course-curriculum-{1440,390}.png`

| Width | Overview                                                    | Detail                                                       |
| ----- | ----------------------------------------------------------- | ------------------------------------------------------------ |
| 1440  | 3-column grid (4 at ≥1500), chips and filters in one row    | 5-column info strip, 2-column overview panels               |
| 1280  | 3-column grid, list rows hide the status column             | info strip stacks progress above the facts                  |
| 768   | 2-column grid, filters stack, controls right-aligned        | 1-column panels and resources, 3-column facts                |
| 390   | 1-column cards, horizontally scrollable chips, full-width search | stacked header, 2-column facts, wrapping tabs, compact section headers |

No horizontal page overflow at any tested width (asserted in E2E).

## 6. Files

**Added**

- `src/app/(dashboard)/courses/layout.tsx`
- `src/features/courses/`:
  - `constants.ts` and `courses.css`
  - `types/index.ts` and `schemas/index.ts`
  - `lib/{progress,filters,mappers,format}.ts`
  - `state/{courses-reducer.ts,courses-context.ts,courses-provider.tsx}`
  - `hooks/use-hash-tab.ts` and `data/sample-data.ts`
  - `components/` (29 files): overview, cards, list, filters, stats, menus,
    dialogs, detail tabs, curriculum, resources, history and shared
    primitives
  - `tests/` (5 files)
- `tests/courses.spec.ts`
- `docs/architecture/course-management.md`,
  `docs/architecture/course-data-model.md` and
  `docs/development-reports/phase-02-report.md`
- 10 screenshots in `docs/screenshots/`

**Modified**

- `src/app/(dashboard)/courses/page.tsx`: renders `CoursesWorkspace`.
- `src/app/(dashboard)/courses/[courseId]/page.tsx`: renders `CourseDetail`,
  sample-id static params, and noindex for other ids.
- `src/features/courses/index.ts`: the public API.
- `src/config/modules.ts` and `modules.test.ts`: courses → `in-progress`.
- `tests/dashboard.spec.ts`: the 3 assertions listed above.
- `package.json` and `package-lock.json`:
  - added 3 dependencies
  - added the feature glob to `format` and `format:check`
  - npm re-sorted the existing entries alphabetically, with no version
    changes

**Unchanged on purpose**

- the Education Dashboard (`src/components/dashboard/*`)
- `src/data/dashboard.ts`
- `src/styles.css`
- shell, layout and theme

`CoursePlaceholder` in `module-states.tsx` is no longer routed to, but it was
left in place to avoid modifying Phase 01 components.

## 7. Known limitations

- **No persistence.** Data resets on reload, and courses created in the
  session cannot be opened from a fresh tab. This is disclosed in the UI and
  intended for this phase.
- **The dashboard is not connected to the store.** The Phase 01 dashboard
  still reads its own illustrative data, so edits made under `/courses`
  don't appear there. Its ids and counts match the seed data, which a unit
  test enforces.
- **Reordering** uses move up/down menu actions. There is no drag-and-drop.
- **No undo** after delete. Confirmation dialogs guard every delete.
- **Status filter "All"** hides archived courses by design. The option is
  labelled "All (excluding archived)".
- **Manual status.** A user can set a lifecycle status manually that
  disagrees with progress, for example Completed at 0%. Status re-syncs on
  the next topic change.
- **Clicks before hydration.** Prerendered pages ignore clicks made before
  hydration finishes, as in any React app. E2E waits for network idle before
  interacting.

## 8. Recommended next phase (requires explicit approval)

Phase 03 candidates, not started:

- persistence behind the existing `Result`-returning CRUD surface (e.g.
  Supabase tables mirroring the normalized model)
- wiring the dashboard to the course store
- the Study Planner consuming topics and estimated durations
