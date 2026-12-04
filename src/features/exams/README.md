# Feature: Examination Preparation Management

> **Merge-review update (2026-12-04):** Phase 03 has now landed on main via PR #5
> (`9c19178`). PR #4 incorporates it, preserves a single shared course/planner/exam
> provider composition, and passes 201 unit tests plus 56 browser tests, including
> the actual planner regression suite. Earlier references below to absent planner
> source describe the initial Phase 04 checkpoint. The examination-to-planner
> adapter is still **not connected**; study-session/calendar linkage remains
> outstanding, not delivered by this merge review.

**Status:** Phase 04 frontend implemented and verified. The Academic Planner
(Phase 03) is now on `main`, but the `ExaminationPlannerAdapter` port is not
wired to it yet, so examination preparation cannot create planner sessions.

**Routes:** `/examinations`, `/examinations/[examId]`; legacy `/exams` redirects.

**Public API:** import from `@/features/exams`, never a cross-feature deep path.

Owns in-memory examinations, syllabus hierarchy, shared topic tracking, manual PYQ
logs, mock-result history/normalized analytics and revision workflows. It references
existing Phase 02 course/topic/resource IDs and never creates duplicate courses.
The dashboard layout mounts one shared provider for each domain. Reloading resets
the clearly labelled illustrative data; nothing is saved permanently.

`ExaminationPlannerAdapter` is a port for the existing planner's sessions/calendar,
not a second scheduler. Without it, scheduling returns an explicit unavailable
result and the interface states no session/event was created. Adapter mock tests
are not evidence of actual planner integration.

See:

- [Management architecture](../../../docs/architecture/examination-management.md)
- [Data model](../../../docs/architecture/examination-data-model.md)
- [Syllabus](../../../docs/architecture/syllabus-management.md)
- [Mock analytics](../../../docs/architecture/mock-test-analytics.md)
- [Phase 04 report](../../../docs/development-reports/phase-04-report.md)

No backend, storage, external official paper API, online examination engine, AI or
Phase 05 implementation is included.
