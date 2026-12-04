# Academic Calendar (Phase 03)

`/planner/calendar` renders `AcademicCalendar`
(`src/features/planner/components/academic-calendar.tsx`), backed by the pure
helpers in `lib/calendar.ts` and `lib/dates.ts`.

## 1. One data source

The calendar keeps no data of its own. On every render,
`calendarItems(sessions, events)` maps planner **study sessions** and
**academic events** to a common `CalendarItem`
(`kind`, `type`, dates, times, `allDay`, status, priority, `courseId`,
`subjectId`). Because of this:

- A session created from the calendar, Study Sessions, the Weekly Schedule,
  the Overview or the dashboard's "Plan Study Session" button shows up
  everywhere immediately.
- Editing or deleting an item from any view updates every other view.
- The **Weekly Schedule** (`/planner/schedule`) reads the same `sessions`
  array, with the same overlap (`overlapMap`) and lane (`layoutLanes`)
  helpers.

## 2. Item types and colours

| Type                   | Source record              | Token            |
| ---------------------- | -------------------------- | ---------------- |
| Study Session          | `StudySession`             | `--pl-session`   |
| Examination            | `AcademicEvent`            | `--pl-exam`      |
| Assignment Deadline    | `AcademicEvent`            | `--pl-deadline`  |
| Revision               | `AcademicEvent`            | `--pl-revision`  |
| Academic Project       | `AcademicEvent`            | `--pl-project`   |
| General Academic Event | `AcademicEvent`            | `--pl-general`   |
| Milestone (agenda only) | `Milestone`               | `--pl-milestone` |

Colour is never the only signal: every chip also has a type label or
accessible name, and completed, skipped and cancelled items are struck
through and carry a status badge.

## 3. Views and navigation

- **Month:** a Monday-first 6×7 grid (`monthGrid`) with out-of-month days
  dimmed and today highlighted. Each day shows up to three items plus a
  "+N more" button. Clicking a day number selects it.
- **Week:** Monday–Sunday columns (`weekDates`) with all-day items first,
  then timed items.
- **Day:** a time-ordered list for one date.
- **Prev / Today / Next** move by a month, week or day depending on the view
  (`addMonths` clamps the 31st to the last day of shorter months). The title
  updates (e.g. "December 2026", "Nov 30 – Dec 6, 2026",
  "Friday, December 4, 2026").
- Below the grid, a **selected-day panel** lists that day's items with Day
  view, + Session and + Event shortcuts pre-filled with that date.
- An **Upcoming** list (next 14 days) is grouped by relative day ("Today",
  "Tomorrow", "In 3 days") and shows status badges.

## 4. Operations

| Operation      | How                                                                 |
| -------------- | ------------------------------------------------------------------- |
| Create         | Header buttons or day-panel shortcuts (the date is pre-filled)      |
| View details   | Click any chip; a details dialog shows type, time, status, links    |
| Edit           | From details: opens the session or event form                       |
| Delete         | From details, with a confirmation dialog                            |
| Filter by type | Toggle chips (`aria-pressed`) with live counts; all six types       |

Multi-day events appear on every date from `startDate` to `endDate`
inclusive (`isWithin`). All-day events have no times.

## 5. Date correctness

All dates are `YYYY-MM-DD` strings handled as local calendar days (see the
data-model document §1). The grid, navigation and "today" never go through
UTC, so an item on 2026-12-04 stays on the 4th in every time zone, including
across DST changes. `dates.test.ts` covers month and year rollover,
Monday-first weeks, leap years and month-end clamping. The E2E test navigates
months, weeks and days and checks the titles.

## 6. Mobile

Under 768 px, month cells shrink and show coloured **dots** instead of chips.
Tapping a day fills the selected-day panel below the grid, so every item stays
reachable without horizontal scrolling. Filter chips scroll horizontally, the
week view stacks days vertically, and dialogs fit within 390 px (checked by
E2E).
