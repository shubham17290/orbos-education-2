# Study Session Data Model (Phase 03)

Types live in `src/features/planner/types/index.ts`, schemas in
`schemas/index.ts`, and the rules in `lib/sessions.ts` and
`state/planner-reducer.ts`. All records extend the shared `Entity`
(`id`, `createdAt`, `updatedAt`).

## 1. Date and time representation

- **Dates** are local calendar dates, `YYYY-MM-DD`. **Times** are wall-clock
  times, `HH:mm`, on a 24-hour clock.
- They are never mixed with the local time zone. `lib/dates.ts` turns a date
  string into a `Date` at **UTC midnight** (`Date.UTC(y, m - 1, d)`), does the
  arithmetic (`addDays`, `addMonths`, `startOfWeek`, `monthGrid`, …) and reads
  the result back with UTC getters only. Because UTC has no offset and no DST,
  a date never moves to the neighbouring day, whatever the viewer's time zone.
  `dates.test.ts` covers month and year rollover, leap years and month-end
  clamping.
- "Today" is the only local value. `localToday()` reads the viewer's clock
  using local getters, so "today" matches the viewer's wall calendar.
- Timestamps that record when something happened (`startedAt`, `completedAt`,
  `createdAt`) are ISO date-time strings.

## 2. Entities

### StudySession

| Field                       | Notes                                                       |
| --------------------------- | ----------------------------------------------------------- |
| `title`                     | Required, trimmed, ≤ 120 chars                              |
| `subjectId`                 | Planner subject (optional)                                  |
| `courseId`                  | Phase 02 course (optional)                                  |
| `topicId`                   | Phase 02 topic (optional); requires `courseId`              |
| `date`                      | `YYYY-MM-DD`                                                |
| `startTime` / `endTime`     | `HH:mm`; the end must be after the start on the same day    |
| `priority`                  | `low` · `medium` · `high`                                   |
| `description`               | Optional                                                    |
| `status`                    | `planned` · `in-progress` · `completed` · `skipped`         |
| `startedAt`                 | Set when the session is started                             |
| `completedAt`, `actualMinutes` | **Completion record**; both are set only when `completed` |

**Planned duration is derived** from `endTime − startTime`
(`plannedMinutes`) and never stored, so it cannot disagree with the times.
The form shows it live. The form also derives `courseId` from the chosen
subject when the subject is linked to a course.

### AcademicEvent

`title`, `type` (`examination`, `assignment-deadline`, `revision`,
`project`, `general`), `startDate`, optional `endDate` (inclusive, for
multi-day events), `allDay`, optional `startTime` / `endTime`, `description`,
optional `courseId` / `subjectId`, `priority`, and `status` (`scheduled`,
`completed`, `cancelled`). Study sessions are separate records, and the
calendar shows both as **Study Session** plus the five event types (six types
in total).

Examination and assignment-deadline events are calendar entries only. They do
not implement examination preparation or assignment management, which are
later phases.

### Subject

`name`, `description`, `category` (the Phase 02 course categories),
`courseId`, optional `sectionId`, `priority`, `targetDate`, and
`manualTotalTopics` / `manualCompletedTopics`, which are used only when the
subject is not linked to a course. **Total, completed and progress values are
derived** by `getSubjectProgress` (see the planner architecture document §4).

### Milestone

`title`, `description`, optional `courseId` / `subjectId`, `targetDate`,
`priority`, `status` (`not-started`, `in-progress`, `completed`, `delayed`),
and `completedDate`. **Overdue** is derived, never stored: the target date is
before today and the status is not completed. The quick status control
(`milestone/set-status`) sets `completedDate` to today when the status becomes
completed and clears it when the status moves away from completed. In the
edit form, the completion date can be set to any valid date, and it is
required whenever the status is completed.

### SessionTimer

`{ sessionId, runningSince: epochMs | null, accumulatedMs }`. Only one timer
exists at a time.

## 3. Session lifecycle

```
            start / timer start            complete (minutes)
 planned ───────────────▶ in-progress ───────────────▶ completed
    │  ▲                        │                          │
    │  └──────── reopen ────────┴──────── reopen ──────────┘
    └───────── skip ("Cancel") ─────────▶ skipped ── reopen ─▶ planned
```

- `session/complete` requires a valid completion record. `actualMinutes`
  must be a finite number from 1 to 1440; it is rounded, and `completedAt` is
  set to now. Invalid input is rejected and state is left unchanged. The
  completion dialog pre-fills the planned duration or the timer's elapsed
  minutes.
- `session/skip` is the "Cancel" action on Today's Schedule. It keeps the
  record for history and analytics instead of deleting it.
- `session/reopen` clears `startedAt`, `completedAt` and `actualMinutes`.
- Editing a session keeps its status. Editing a completed session keeps its
  completion record.
- Deleting asks for confirmation. Completing, skipping or deleting a session
  that owns the timer also clears the timer.

## 4. Overlaps

`rangesOverlap` treats sessions as half-open intervals `[start, end)` on the
same date, so back-to-back sessions (09:00–10:00 and 10:00–11:00) do **not**
overlap. Skipped sessions are ignored. `findOverlaps` reports clashes for the
session being created or edited, and the form shows a warning that names the
clashing sessions. `overlapMap` flags every overlapping pair for the weekly
schedule and calendar. Overlaps never block saving; the spec says to "detect
and report, not block".

`layoutLanes` places overlapping sessions side by side in the week and day
views. `freeSlots` reports open (unscheduled) time inside the display-only
`STUDY_WINDOW`, 08:00–22:00.

## 5. Timer

The timer panel on Study Sessions supports **start, pause, resume, stop and
discard**:

- `timer/start` also moves a planned session to in-progress.
- Elapsed time is **computed from timestamps**:
  `accumulatedMs + (now − runningSince)`. It is not a counter incremented by
  an interval. This keeps it accurate if the tab is throttled.
- Display refresh comes from `useNow(1000)`. That hook runs only while the
  timer is running and clears its interval on pause and on unmount.
- **Stop** opens the completion dialog pre-filled with the elapsed minutes
  (at least 1).

**Limitations, stated in the UI as well:** the timer only counts while Orb
Education is open in this tab, and it is lost on reload. It is **not** a
background service and sends no notifications. Moving to another dashboard
page within the app keeps it running, because the provider lives in the
dashboard layout.

## 6. Derived analytics

`lib/analytics.ts` derives every figure from sessions:

- `summarize`: planned and completed hours, session counts, completed,
  skipped, completion rate and average completed duration.
- `dailyActivity` and `weeklyActivity`: planned vs completed minutes per day
  and per week.
- `subjectDistribution`: completed minutes per subject (sessions without a
  subject are grouped under "No subject").
- `consistency`: days with at least one completed session in a window, plus
  the current streak.
- `overviewStats` and `upcomingAgenda`: the overview stat cards and the
  upcoming events/milestones list.

Planned hours count every non-skipped session. Completed hours use
`actualMinutes`, not the planned duration.

## 7. Sample data

`createPlannerSample(today)` generates 6 subjects (Engineering Mathematics,
Operating Systems, DBMS, Computer Networks, DSA, Theory of Computation), each
linked to a real Phase 02 course section. It also generates 34 sessions across
the past four weeks and the coming week, 6 events and 5 milestones, all with
ids prefixed `sample-`. `course-integration.test.ts` checks that every
reference resolves against the Phase 02 sample and that no topic data is
copied.
