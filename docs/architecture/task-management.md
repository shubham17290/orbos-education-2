# Tasks, subtasks and deadlines

## Single task model

A Task belongs to exactly one assignment or project (`ownerType`, `ownerId`) and
optionally another task (`parentTaskId`). Subtasks are tasks, not a second entity
implementation. Fields include title, notes, start/due dates, estimated/actual
minutes, priority, status, completion timestamp, optional examination/syllabus
references and existing planner study-session IDs. Course/subject context comes
from the owner; it is not copied into every task.

Statuses: to do, in progress, under review, completed, blocked. Dates are nullable;
known due date must follow start date. Duration must be finite and nonnegative. A task
is completed iff its completion timestamp is present; completion timestamps must be valid ISO datetimes. The UI supplies that timestamp on completion and clears it on reopen.

## Reducer invariants

- Linked owners/parents must exist. Parent and child share the same work owner.
  Self-parenting, ancestry cycles and moving a task with descendants across owners
  are rejected. The UI offers direct-child creation; the model supports hierarchy.
- A parent cannot be explicitly completed while its children are incomplete.
  All-complete children roll up completion; reopening a child reopens ancestors.
- Explicitly reopening a completed parent reopens its completed descendants to
  To Do; otherwise rollup would immediately undo the Reopen button. This behavior
  is explained above the task manager.
- Progress and analytics count only leaf tasks. Parent count is not confused with
  independently completed work. Tasks without subtasks are leaves.
- Deleting a task removes all descendants after confirmation. Recompute parent
  rollups and owner progress immediately; no cached independent progress fields.
- Archived project children are read-only, including through reducer operations.

## UI

Global Tasks and owner detail tasks share TaskManager. Create/edit, complete/reopen,
add subtask, copy, delete, notes, duration, search, status and priority filters are
available. Views: List View and Kanban View. Kanban groups by status, priority or
deadline. Status/priority controls move cards; drag-and-drop is intentionally not
implemented. Mobile stacks columns vertically and uses the same keyboard-operable
controls rather than requiring horizontal drag.

The Plan study session action opens Phase 03's existing form with owner course,
topic, target date and estimated duration where known. After saving, Edit task can
select authoritative sessions explicitly. There is no implicit task completion on
session completion, no duplicate session, and no backend scheduling call.

## Deadlines and calendar

`deadlines(state)` creates stable, read-only assignment/project/task sources.
A task's source URL is its owning work detail page. Completed items remain available
in completed views; completed/submitted/evaluated work never becomes overdue.
Archived projects do not contribute sources. Date-less records are not fabricated
into dated deadlines. Deadline counts can include an owner and its own task
deadlines as distinct obligations; they are not a unique-workload estimate.

The manager includes Today/Tomorrow/This week/Upcoming/Overdue/Completed filters,
kind and priority filtering, chronological and calendar views, day offsets, original
entity links and metrics. This week means today through local Sunday; upcoming
is strictly after today. The calendar view reuses WorkDeadlineCalendar, a restricted wrapper
of the existing AcademicCalendar (no planner-only create controls). The full planner
calendar merges the same source registry with authoritative sessions/events/exams/
milestones. Projection never mutates planner events or copies work into planner state.

`CalendarSourcesProvider` merges namespaced read-only arrays. AssignmentsProvider
publishes/cleans up `academic-work`; `sourceCalendarItems` creates stable prefixed
calendar IDs and sourceHref. Calendar clicks navigate to source rather than opening
an editable planner-event dialog. Work priority and completed state are carried to
calendar entries; original entity remains the single edit location.

## Analytics and tests

Task totals/statuses/overdue statistics count all task records, including aggregate
parents; only owner progress and the dashboard progress bar count leaves. Weekly
completions use known completion timestamps converted to local dates in four
consecutive seven-day buckets ending today;
reopened tasks no longer count as current completions. Parent and child task
completions can both appear in task throughput; this is not unique effort. Upcoming workload is a
seven-day count of known open deadlines, not hours, capacity or predicted effort.

Unit tests cover ownership/cycles/cascades, completion rollups, reopen, status and
validation; integration tests cover stale references, no event copies and stable
source projection. Playwright covers CRUD, grouping, mobile views, real session
linking, original-source navigation and local-midnight refresh in Asia/Kolkata.
