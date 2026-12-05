# Phase 05 — Assignment & Project Tracking

Date: 2026-12-04 (requested phase date). Branch: `arena/4eb90558-orbos-education-2`.
Audited starting HEAD: `1d32ca793a6082ae51e064b701117669813f84e1`.

## A. Verdict

Implemented and verified as a **frontend-only Phase 05**, integrated with the
existing Phases 01–04. No Phase 06 work, backend, migration, dependency addition,
external project/exam API, cloud storage, upload or AI feature was introduced.
Read the limitations in U before treating the prototype as a permanent work log.

## B. Audit and pre-edit plan

Audited Git/worktree, Phase 00–04 development reports, architecture and module-scope
documents, feature/public API boundaries, shared controls/styles, Dashboard,
Courses, Planner, Examinations, route conventions, provider lifetimes, Result types,
Zod validation, calendar conversion and testing configuration. Phases 03 and 04
were actually present and integrated; no placeholder dependency blocker remained.
The untouched baseline `npm run verify` passed before edits.

The communicated pre-edit plan was to add a normalized academic-work domain,
validate independent work and shared IDs, build seven workspace sections and detail
routes using shared UI, add tasks/submissions/resources and derived analytics,
project original deadlines into the existing calendar, make only targeted dashboard
changes, then run all regressions, document and checkpoint. The implementation
follows that ordering and preserves existing stores/routes rather than rebuilding.

## C. Assignment management

Create/edit/view/confirmed delete and configuration duplication; title, description,
course/subject/topic, optional exam/syllabus topic, category, dates, priority,
estimated time, instructions, resources and submission history. Search and subject,
status/deadline filters; progress/status/deadline cards and Overview metrics.
Submitted/evaluated requires submission evidence; overdue is derived and does not
overwrite finished work. Duplicate does not copy history or owned task records.

## D. Project management

Project-first `/projects` and `/projects/[projectId]`, shared workspace Projects
section, CRUD, archive/restore, lifecycle filters, objectives, timeline dates,
technology, repository/docs links, leaf-task progress, resources, original deadlines
and activity. Seven required category families. Archived child mutations are
blocked. Explicit completion requires nonzero all-complete task leaves; reopening
required work reopens completed projects. Restore returns to Planning.

## E. Task and subtask management

One Task type for parent/child work; assignment/project owner, title/notes, dates,
priority, status, duration, completion timestamp and exam/session links. CRUD,
complete/reopen, child creation, copy and descendant deletion; cycle/ownership
checks. Child completion rolls up parents. Reopening a completed aggregate reopens
completed descendants. List and Kanban support search/status/priority filters and
status/priority/deadline grouping; accessible selects move cards, not drag/drop.
Owner progress excludes parent containers to prevent double counting.

## F. Deadline management

Today/tomorrow/remaining week/upcoming/overdue/completed metrics and filters, kind,
priority, chronological list, days remaining/overdue, original entity links and a
calendar view that reuses AcademicCalendar. Due-only records are projected with
stable IDs; no duplicated planner event records. Work-only calendar controls remain
calendar navigation/view controls, not fake event-creation actions. The full planner
calendar also sees the same sources and opens the owning work detail.

## G. Submission management

Versioned history with not submitted/submitted/under evaluation/evaluated/
resubmission-required states, dates, notes, URL, optional version/marks/maximum/
feedback. CRUD and resubmission create real records in the in-memory state. Marks
range and evaluation-state validation; required dates for non-Not Submitted states.
Latest appended version synchronizes the assignment status. No files are uploaded
or submissions delivered to an institution.

## H. Resource management

CRUD/filter and safe external links for PDF/documentation/website/GitHub/video/
research paper/notes/other. HTTP(S) without credentials, noopener/noreferrer. Existing
course resources are referenced by ID and resolve current title/URL rather than
copying source records. Ownerless/stale references are reconciled; unsafe Open
controls are never rendered. Resource type is the reference's own filter tag.

## I. Assignment analytics

Current totals, completed work (completed/submitted/evaluated), pending, submitted,
overdue, latest-known on-time submission percentage, four consecutive seven-day
completion buckets and seven-day deadline workload. Unknown on-time denominator is
an em dash, not 0% performance. Workload counts dated obligations, not predicted hours.

## J. Project analytics

Current total/active/completed/on-hold, mean nonarchived project progress, and
progress-change history from actual task-state transitions. Initial illustrative
history is labeled; no retrospective prediction or fabricated completion trend.

## K. Task analytics

Current task-record totals, completed/in-progress/blocked/overdue, weekly completed
timestamps and grouping counts. These counts include parents/subtasks as separate
records; task throughput is not unique effort. Owner/dashboard progress counts only
leaves. Reopening clears completion time and removes that task from current-completion
buckets; assignment activity history still records past completion transitions.

## L. Phase 02 integration

Reuse existing course, section-as-subject, topic and resource IDs, filter dependent
selectors, reconcile deleted/stale links. Independently owned academic work survives
source deletion. No duplicate course/subject/topic/resource store. Work completion
does not silently complete course topics.

## M. Phase 03 integration

Read-only CalendarSources registry bridges provider ordering without a circular
Planner→Assignments import. `sourceCalendarItems` projects stable links into the
existing AcademicCalendar and upcoming list; original entities remain the edit
location. Tasks open the existing real study-session form and explicitly link
existing session IDs through Edit task after creation. No fabricated or cloned
sessions, and deleting work never deletes authoritative planner sessions.

## N. Phase 04 integration

Assignments/projects/tasks optionally reference existing examination/syllabus-topic
IDs with dependent selection and stale-link reconciliation. Source examination
navigation remains functional. No duplicate exam/syllabus entities or implied
completion propagation. The separate pre-existing examination-preparation→planner
adapter remains unwired; this phase does not claim to implement it.

## O. TypeScript, lint and formatting

Final `npm run verify`: type generation + strict TypeScript **PASS**, ESLint **PASS**
with no warnings, Vitest **PASS**, production build **PASS**. `npm run format:check`
and `git diff --check`: **PASS**. Format scripts now include Phase 05 and shared
calendar-source paths. Existing toolchain and dependencies are unchanged.

## P. Production build

Next production build generated **37 static pages**, with dynamic ID fallbacks for
session-created/unknown detail routes. Production browser testing used Playwright's
configured web server. No application API/network write is required by this phase.

## Q. Unit/integration tests

**21 files / 239 tests passed**, including **38 new Phase 05 tests** (30 pure
state/schema/selector and 8 shared-link/calendar integration tests). Coverage includes
CRUD/cascades, archive guards, invalid dates/ranges, task ancestry/rollups/reopen,
submissions/evaluation/resubmission, resource validation, derived metrics/zero states,
shared IDs/stale references and stable calendar projection without event copies.
Original Courses/Planner/Exams/core tests passed in the same run.

## R. End-to-end regressions

Full `npx playwright test`: **72/72 passed**, one worker, approximately 9.5 minutes.
This includes 16 Phase 05 scenarios plus the existing Dashboard, Courses, Planner and
Examinations suites. New flows cover assignment/project/task/subtask CRUD,
validation/duplicate/archive/status, submissions/history/resubmission, resources and
safe links, original-deadline edit→calendar→original source, actual planner-session
selection, shared course/exam navigation, live dashboard updates, no network writes,
unknown IDs, empty filters, accessibility and local-midnight refresh.

Initial browser failures exposed label-query ambiguity, one duplicated Calendar
link selector and locale/date expectations. Explicit select accessible names,
scoped navigation and correct locale-aware expectations resolved those failures.
Review also caught a parent Reopen action that would be immediately undone by rollup;
its semantics were fixed and a dedicated reducer regression added before final run.
Final review also removed planner-only create controls from the work-only calendar
in month/week/day modes and added a browser regression. A hydration-race tab
selector now verifies tab selection before proceeding. All 72 tests were rerun
successfully after those final changes.

## S. Responsive and accessibility verification

Workspace overview/assignments/Kanban checked at **1440, 1280, 768 and 390px** with
no viewport overflow. Mobile forms and dark theme pass browser checks. Mobile Kanban
stacks columns; tabs scroll within their own strip. Shared accessible dialogs retain
Escape/focus return, error alerts and labeled fields. Automated axe checks passed
across workspace sections/form/project detail and existing module checks. Automated
checks are not a substitute for full manual assistive-technology certification.

Evidence: `docs/screenshots/phase-05/` (overview, assignments and Kanban at all four
widths plus dark mobile). Dashboard and planner screenshots refreshed where the
integration changed their output; unrelated previous-phase screenshot churn removed.

## T. Files and checkpoint

Main additions:

- `src/features/assignments/{schemas,types,data,lib,state,components,tests}/`,
  `assignments.css`, public `index.ts` and README.
- `/assignments/[assignmentId]`, `/projects`, `/projects/[projectId]` routes.
- `src/components/calendar/calendar-sources.tsx`, `src/types/calendar-source.ts`.
- `tests/assignments.spec.ts`, `docs/screenshots/phase-05/`.
- `docs/architecture/{assignment-management,project-management,task-management,submission-management}.md`.

Targeted modifications: dashboard layout/provider composition, dashboard page and
summary/progress/Add Assignment wiring, shell detail titles/module status, planner
calendar/types/public exports, examination dashboard composition props, dashboard
regression expectations and formatting script scope. No new backend or dependencies.

Checkpoint subject: **`feat(assignments): implement assignment and project tracking`**.
The final response records its exact hash after successful verification and review.
The report is included in that checkpoint; a self-referential commit hash cannot be
embedded in the same commit. Retrieve it via `git log -1 --format='%H %s'`.
No new PR/merge was requested for this phase.

## U. Known limitations, backend transition and next phase

- In-memory state only; reload resets samples. No persistence, cross-tab sync,
  authentication, durable audit, external evaluation verification or delivery.
- Source links can be removed when upstream entities disappear; work itself remains.
  Samples modified in this session are marked session; initial sample history stays
  illustrative. Analytics include both, not a claim about the user's real results.
- Version labels are optional, not unique keys; latest means insertion order. Future
  submission dates are accepted as unverified user input. Marks/feedback are optional
  for evaluation when unknown. No upload, signed URL or document parsing.
- Activities capped at 500; charts/buckets use recorded observations only. Task
  counts/deadlines can include both a parent and children; no capacity inference.
- Planner creation is explicit followed by session-ID selection, not automatic
  scheduling/completion sync. No drag/drop or notifications/reminder service.
- The prior dashboard's unrelated demo cards/actions remain illustrative; only the
  requested academic-work summary/progress/creation was integrated here. The older
  Add Course notice was not expanded into unrelated module work.
- Future backend integration needs authenticated ownership, normalized durable IDs,
  server Zod-equivalent validation, FK/transaction/cascade rules, optimistic version
  handling, date/time policy, durable immutable history and explicit audit provenance.
  Calendar should keep its source projection contract rather than copy events.

**Stop after Phase 05. Phase 06 requires explicit user approval.**
