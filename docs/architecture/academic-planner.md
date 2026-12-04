# Academic Planner — Architecture (Phase 03)

The Academic Planner is the `planner` feature (`src/features/planner`), served
under `/planner`. It covers study sessions, an academic calendar, subjects,
a weekly schedule, milestones and progress analytics. It runs **only in the
frontend**: there is no backend, database, API, AI or external calendar sync.

Related documents:

- [`study-session-data-model.md`](./study-session-data-model.md): entities,
  lifecycle, validation, overlaps and the timer.
- [`academic-calendar.md`](./academic-calendar.md): calendar views, date
  handling and how the calendar shares data with the weekly schedule.
- [`course-data-model.md`](./course-data-model.md): the Phase 02 course store
  that the planner references.

## 1. Routes

The existing **Study Planner** sidebar item points to `/planner`. The sidebar
uses a `startsWith` check, so it stays active on every nested section. Each
section is a nested App Router route, so it has its own URL and works with the
back/forward buttons and deep links:

| Route                 | Section         | Component         |
| --------------------- | --------------- | ----------------- |
| `/planner`            | Overview        | `PlannerOverview` |
| `/planner/calendar`   | Calendar        | `AcademicCalendar`|
| `/planner/sessions`   | Study Sessions  | `SessionsView`    |
| `/planner/subjects`   | Subjects        | `SubjectsView`    |
| `/planner/schedule`   | Weekly Schedule | `WeeklySchedule`  |
| `/planner/milestones` | Milestones      | `MilestonesView`  |
| `/planner/progress`   | Progress        | `ProgressView`    |

Each route file under `src/app/(dashboard)/planner/` is a thin server
component that renders one public view from `@/features/planner`. A shared
`PlannerPage` provides the eyebrow, title, subtitle, date, the **Add Study
Session** / **Add Academic Event** actions and the section navigation (`nav`
labelled "Planner sections", with `aria-current="page"` on the active link).
`DashboardShell` maps every `/planner/*` path to the header title
"Study Planner".

## 2. Folder layout

The spec suggested `components/hooks/services/types/utils/data`. This repo's
Phase 02 convention uses `lib/` for pure logic and `state/` for the store, so
the planner follows the existing convention instead:

```
src/features/planner/
  index.ts             Public API (the only import path allowed by ESLint)
  constants.ts         Enumerations, labels, STUDY_WINDOW, PLANNER_SECTIONS
  planner.css          `pl-*` styles (imported once by the provider)
  types/               Domain types (StudySession, AcademicEvent, Subject, …)
  schemas/             Zod schemas for every form + the completion record
  lib/                 Pure functions, unit-tested
    dates.ts           Local calendar-date and wall-clock arithmetic
    sessions.ts        Duration, overlaps, lanes, open time, timer elapsed
    calendar.ts        Sessions + events → CalendarItem, grouping, filtering
    subjects.ts        Subject progress adapter over the Phase 02 course store
    milestones.ts      Overdue / upcoming / filtering / sorting
    analytics.ts       Totals, daily/weekly activity, distribution, consistency
    mappers.ts         Form values ⇄ domain inputs
  data/sample-data.ts  Illustrative sample generated relative to today
  state/               Reducer, context, provider
  hooks/use-now.ts     Ticking clock for the timer display
  components/          Views, dialogs, chart, timer panel, shared UI
  tests/               Vitest unit tests (73)
```

"Services" are not a separate folder: with no network layer, all logic is
pure functions in `lib/`, and the provider is the only stateful unit.

## 3. State management

```
(dashboard)/layout.tsx
  └─ Suspense
       └─ CoursesProvider        Phase 02 store (courses, sections, topics, …)
            └─ PlannerProvider   Phase 03 store (sessions, events, subjects, milestones, timer)
                 └─ DashboardShell → route page
```

- **One normalized store.** `plannerReducer(state, action, meta)` is pure.
  `meta` carries `{ id, now, nowMs, today }`, so ids and clocks can be injected
  in tests. Actions: `planner/seed`, `session/{create,update,delete,start,
  complete,skip,reopen}`, `event/{create,update,delete}`,
  `subject/{create,update,delete}`, `milestone/{create,update,set-status,
  delete}` and `timer/{start,pause,resume,clear}`.
- **Both providers live in the dashboard layout.** This keeps planner and
  course state alive across client navigation between `/dashboard`,
  `/courses/*` and `/planner/*`. Previously `courses/layout.tsx` mounted
  `CoursesProvider`; it was removed because the provider now sits one level
  higher, so there is still exactly one course store.
- **`usePlanner()`** exposes the state, `today`, a `lookup` helper (course,
  section, topic, subject, subject progress), typed commands that validate
  with Zod and return `Result<{ id }>`, and a single `dialog` slot ("one
  dialog at a time"). Views never dispatch raw actions.
- **Seeding.** Sample data is generated relative to the viewer's local
  "today". To avoid a server/client date mismatch, it is created on the client
  during render (`seededFor` state). `ready` is false until then, and views
  show a short loading state. No `setState` happens inside effects.
- **Everything else is derived.** Stats, charts, overlaps, open time,
  overdue milestones, the agenda and subject progress are computed with
  `useMemo` from the store. Nothing derived is stored, so every update shows
  immediately in every section.

## 4. Integration with Course Management (Phase 02)

The chain is **Course → Subject → Topic → Session**, built on references,
not copies:

| Planner record | References                                   | Resolved via |
| -------------- | -------------------------------------------- | ------------ |
| Subject        | `courseId`, optional `sectionId`             | course store |
| Study session  | `subjectId`, `courseId`, optional `topicId`  | course store + planner subjects |
| Academic event | optional `courseId`, `subjectId`             | same         |
| Milestone      | optional `courseId`, `subjectId`             | same         |

- **No duplicate course system.** The planner imports only the public API of
  `@/features/courses` (`useCourses`, types and `calculatePercent`), which was
  extended this phase. It never stores a course title, topic title or topic
  status.
- **Subject progress uses topic completion.** This is the minimal adapter
  `getSubjectProgress`. A subject linked to a section counts that section's
  topics, and one linked to a whole course counts all of its topics. An
  unlinked subject uses its own manual counts. If the linked course or section
  was deleted, the source is reported as `missing` and the UI says so.
- **Completing a session can complete its topic.** This is opt-in: the
  completion dialog offers "Also mark topic … as completed in My Courses".
  When checked, the planner calls the Phase 02 `topic/set-status` action, so My
  Courses, course progress and subject progress all update together.
- **Navigation back to courses.** Course names on session cards, rows,
  details, events, subjects and milestones link to `/courses/[courseId]`.
- **Documented gap:** Phase 02 has no "subject" concept. Its closest
  equivalent is a course section. The planner's `Subject` is therefore a thin
  planning record that points at a course or section rather than a new
  curriculum entity.

## 5. Validation

All forms use react-hook-form with `zodResolver`. The provider runs the same
schemas again before it dispatches, so a command cannot bypass validation.
Rules: titles must not be blank; dates and times must be real; a session's end
time must be after its start time on the same day; an event's end date and
time must not come before its start; a topic requires a course; a section
requires a course; manual completed topics must not exceed the total; a
completed session needs 1–1440 whole minutes studied; a completed milestone
needs a completion date. Overlaps are reported as warnings and are **never**
blocked. See the data-model document for details.

## 6. Design and accessibility

- Uses the Orb dashboard tokens (`--surface`, `--green`, `--dashboard-*`) and
  the shared `.panel` / `.stat-card` classes. All planner CSS is prefixed
  `pl-`.
- **Event-type colours are defined once**, as `.pl-type-*` setting `--pl-c`,
  and reused by chips, badges, filters, calendar blocks and date chips, with
  separate light and dark palettes. Light-mode colours were darkened during
  verification so text meets WCAG AA (≥ 4.5:1) even on the strongest tint.
- All controls are native buttons, links or form fields with visible focus
  rings. Icon-only buttons have `aria-label`s (e.g. "Start timer: …").
  Dialogs use Radix (focus trap, Escape, focus restore). Toasts are announced
  through a polite live region. The bar chart has an `sr-only` data table.
  Targets meet the WCAG 2.2 24 px minimum.
- Breakpoints at 1280, 1100, 768 and 480 px. On mobile, the month grid
  switches to dot indicators with a day list below it, filter chips scroll
  horizontally, and the week view stacks its days.

## 7. Limitations

- **In-memory only.** State lives in React and lasts only for the browser
  session. Reloading restores the illustrative sample. Persistence needs a
  backend phase.
- The timer only runs while the page is open (see the data-model document).
- Sessions cannot cross midnight. Recurring sessions, reminders and
  notifications are not implemented.
- Sample data is regenerated around "today" on every load, and every sample
  id starts with `sample-`. The UI labels it as illustrative.
