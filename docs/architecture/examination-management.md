# Examination preparation management — Phase 04

> **Merge-review update (2026-12-04):** Phase 03 has now landed on main via PR #5
> (`9c19178`). PR #4 incorporates it, preserves a single shared course/planner/exam
> provider composition, and passes 201 unit tests plus 56 browser tests, including
> the actual planner regression suite. Earlier references below to absent planner
> source describe the initial Phase 04 checkpoint. The examination-to-planner
> adapter is still **not connected**; study-session/calendar linkage remains
> outstanding, not delivered by this merge review.

## Delivery boundary

Frontend-only examination preparation at `/examinations` and `/examinations/[examId]`.
`/exams` redirects to the canonical overview. There is no question-taking engine,
backend, database, storage API, external examination service, AI, or persistence.
Illustrative dates, providers, references and results are labelled as sample data,
not official datasets. Reloading restores the initial samples.

Phase 03 is being implemented independently. At the final repository audit the
planner feature and route are still placeholders. The integration **port** is
implemented/tested; actual calendar/session integration is **blocked**, not delivered.

## Composition and ownership

- Server routes are thin and use the public `@/features/exams` API. Sample detail
  paths have static parameters; arbitrary session-created IDs use the dynamic path.
  Unknown IDs show an explicit return path and `noindex` metadata.
- Dashboard layout owns one `CoursesProvider` and one `ExaminationsProvider`.
  The course route layout no longer mounts a duplicate course store. State survives
  client navigation between courses, examinations and dashboard but not reloads.
- The examination feature composes dashboard primitives through
  `ExaminationDashboard`. Shared dashboard components receive data/slots as props;
  they do not import examination state.
- `schemas/` owns Zod entity/input validation. `types/` infers entity types and
  defines typed commands and the planner relationship.
- `state/exams-reducer.ts` owns immutable CRUD, hierarchy/order/relationship checks,
  deletion cascades, archived-child guards and bounded activity history.
- `state/exams-provider.tsx` owns dispatch, current-state command results, live
  course-reference reconciliation and optional planner projection.
- `lib/analytics.ts` derives all examination metrics from current entities. No
  percentages are saved independently and no weighted readiness score is invented.
- `data/sample-data.ts` is explicitly a frontend seed factory, not a server repository.
- `integrations/planner.ts` owns the adapter port, validated preparation requests
  and stable examination/revision milestone projection.

## User workflows

Overview: counts, search, category/status filters, helpful empty states, examination
cards, create/edit, archive/restore and confirmed cascading deletion. Search matches
name and organization. Archive does not destroy records; restoration resets the
preparation status to **not started**, which the user can edit. Archived child
records are read-only. Completion status is a user decision, not inferred from date.

Detail sections:

1. **Overview**: configuration, days until target, syllabus/practice/mock totals,
   subject coverage, notes/marking rules, preparation integration and activity history.
2. **Syllabus**: subject → unit → topic → optional subtopic, CRUD, collapse/expand,
   sibling reorder, resources and completion actions.
3. **Topic Tracking**: the same topic entities, status/subject filters, editable
   status/priority, hours, PYQ outcomes, revision counts, last studied and notes.
4. **PYQ Practice**: manual reference logs only; year/subject/topic filters,
   known-outcome accuracy and topic/year distributions.
5. **Mock Tests**: record/edit/delete external results, exact history/details,
   normalized chart and comparable aggregate statistics.
6. **Revision**: pending/scheduled/completed records, derived due/overdue views,
   edit/reschedule, complete, delete and explicitly confirmed follow-ups.
7. **Performance**: state-derived exam/subject/date/metric-category views,
   explainable practice signals and insufficient-data messages.

## Shared UI and design

The existing course dialog, field, confirm-dialog and empty-state helpers were
promoted unchanged to `src/components/ui/`; course paths re-export them for
compatibility. The existing Radix dialog/tab behavior, typography, buttons,
progress bars, semantic design tokens and course form classes are reused.
`exams.css` owns examination-specific responsive layout and semantic status styles.
No new packages were added.

Destructive actions require an alert dialog. Forms expose labels, descriptions,
field errors and a summary alert. Tabs support keyboard navigation and selected
state. The SVG chart has a complete textual accessible name and exact history.
Mobile uses single-column cards and contained, horizontally scrollable tabs rather
than wide data tables. Date-only values use local calendar days for due status and
UTC day arithmetic for differences, avoiding DST duration errors. The client day
snapshot refreshes every minute and on focus/visibility changes; SSR uses a neutral
snapshot until hydration.

## Academic Planner handoff (not live)

`ExaminationsProvider` accepts `planner?: ExaminationPlannerAdapter | null`.
The future composition layer must map the **existing** Phase 03 session actions and
store into that adapter:

- `activities`: projection of planner study sessions with `examId`, subject/topic
  references and the authoritative `studySessionId`; do not copy sessions locally.
- `createSession(request)`: create exactly one Phase 03 study session and return
  its ID or a structured failure.
- `syncMilestones(milestones)`: idempotently upsert/delete only owned source IDs
  `examination:<examId>` and `exam-revision:<revisionId>`. Preserve unrelated events.

Archive/date edits/deletion/completion change the next milestone projection. Real
session deletion/unlink policy must be agreed with Phase 03 when its API exists;
no destructive action is sent to an unknown scheduler here. An unavailable adapter
returns a clear conflict and the UI states that **no event or session was created**.
Mock-adapter unit tests prove delegation and validation, not real planner operation.

## Verification and limits

See [Phase 04 report](../development-reports/phase-04-report.md) for executed checks,
responsive evidence and the outstanding Phase 03 integration. No cross-browser or
human screen-reader certification is claimed. No Phase 05 implementation is included.
