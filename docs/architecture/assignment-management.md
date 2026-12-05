# Assignment management — Phase 05

## Scope and composition

Frontend-only academic work at `/assignments` (Overview, My Assignments, Projects,
Tasks, Deadlines, Submissions, Completed Work), `/assignments/[assignmentId]`,
`/projects` (project-first workspace), and `/projects/[projectId]`.
Routes compose the public `@/features/assignments` API. Sample IDs have static
parameters; arbitrary session IDs use dynamic rendering. Missing records provide
an explicit return link. Unknown IDs receive noindex metadata.

There is no backend, persistence, API write, file upload, cloud storage, AI or
institutional submission delivery. A submission is a user's record of something
done elsewhere. Illustrative sample work and user changes have separate provenance
labels. Reload restores samples; separate tabs have separate stores.

The dashboard layout owns this provider order:

```
CalendarSourcesProvider
  CoursesProvider
    PlannerProvider
      ExaminationsProvider
        AssignmentsProvider
          DashboardShell
```

Each domain has one store. `CalendarSourcesProvider` is a read-only presentation
projection registry, not a second scheduler or event repository. No existing
module was rebuilt. Shared dialogs, confirmations, fields, empty states, progress
bars, semantic tokens and Radix tabs are reused. No dependency was added.

## Normalized entities

`WorkState` contains assignments, projects, tasks, submissions, resources and
bounded activity records. Entities have identifiers, created/updated timestamps
and sample/session provenance. Zod is the entity validation source; TypeScript
entity types are inferred. Progress, totals, overdue flags, evaluation labels and
calendar entries are derived, not duplicated entity fields.

Assignment fields: title, description, category, status, priority, assigned/start
date, submission deadline, estimated minutes, instructions and optional course,
subject (existing course section), course topic, examination and syllabus-topic
identifiers. Independent work may omit academic links or unknown dates.

Categories: theory, programming, laboratory, practical, research, documentation,
other. Lifecycle: not started, in progress, completed, submitted, evaluated.
**Overdue is a derived display/filter state**, never a stored status that overwrites
a completed or submitted lifecycle. Pending means not yet completed/submitted/
evaluated. The Overview's Completed Assignments counts completed/evaluated, while
the analytics' Completed work explicitly includes completed/submitted/evaluated.

## Operations and invariants

- Create, view, edit, confirmed delete, duplicate configuration, search, status,
  subject and deadline filters. Duplication deliberately does not copy tasks,
  resources, submissions or activity history, and resets status to not started.
- Real date validation includes leap days; deadlines cannot precede start dates.
  Empty optional numeric values are null rather than fake zeroes.
- Completing every leaf task completes an assignment without submission evidence.
  Reopening a leaf reopens completed work. Assignments without tasks can use the
  manual Completed workflow. Task progress is never separately typed.
- Submitted/evaluated states require submission evidence. The latest submission
  version controls lifecycle, including resubmission required → in progress.
- Deletion cascades to owned tasks/subtasks, submissions, resources and history.
  It never deletes linked courses, examinations or authoritative planner sessions.
- Validations return the project's structured Result errors, rendered as an alert
  and field errors where applicable. Missing records and zero/filter-empty data
  have explicit states. Destructive operations require alert-dialog confirmation.

## State operations

`state/reducer.ts` owns immutable typed save/delete/duplicate commands, ownership,
subtask ancestry, completion consistency, rollups, lifecycle reconciliation,
cascades and activity/progress snapshots. `state/provider.tsx` validates foreign
keys against live Courses/Exams/Planner contexts, returns operation results,
reconciles stale references and publishes derived deadline projections.

`lib/derived.ts` owns selectors and analytics. `lib/links.ts` resolves stale source
IDs without copying upstream records or removing academic work. The generic
schema-validated editor and shared actions boundary provide one modal and one
confirmation per workspace/detail frame.

## Cross-module integration

- **Courses02:** course/section/topic/resource IDs are reused. The subject selector
  is a thin course-section reference, not a duplicated subject catalogue. Dependent
  fields reset when the course/subject changes. Deleted source links are cleared.
  Course resource content and safe URLs resolve from its current source record.
- **Planner03:** assignment/project/task deadlines are projected from their original
  entities into the existing month/week/day Academic Calendar. Stable IDs and
  source routes support live changes, deletion, completion and source navigation.
  No `createEvent` operation is used for projection. Tasks can open the real
  session form, then explicitly select existing studySessionIds in Edit task.
  They do not store session copies or silently link an unrelated newly created
  session. Planner completion and task completion remain independent.
- **Examinations04:** work/tasks may reference existing exams and syllabus topics.
  Topic choices are restricted to the selected exam; deleted links are reconciled.
  Completing work does not silently complete examination or course topics.
- **Dashboard01:** a modest academic-work summary shows pending assignments,
  active projects, open deadlines and recent completed tasks. The existing Add
  Assignment action now opens the real form. Assignments & Projects progress uses
  aggregate leaf-task completion. Other historical demo widgets are not rewritten.

This phase does not implement the separate, pre-existing Phase 04 exam-to-planner
preparation adapter. Phase 05's own required deadline/session integration is live.

## Dates, analytics and limitations

Due/overdue uses YYYY-MM-DD local dates, refreshed every minute and on tab focus/
visibility. Date differences use UTC arithmetic on date-only values to avoid DST
hour shifts. Task/assignment weekly completion buckets use local completion dates.
On-time submission uses the latest submitted version with a known deadline/date;
unknown denominators display an em dash. Project history snapshots are recorded
on real progress changes, not fabricated retrospective estimates. History is
bounded to 500 activities and therefore is not a durable audit trail.

See the Phase 05 report and the project/task/submission architecture documents for
executed checks, formulas, UI limitations and future storage requirements.
