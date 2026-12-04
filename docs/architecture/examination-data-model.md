# Examination data model

## Normalized frontend state

`ExamsState` stores `examinations`, `nodes`, `pyqs`, `mocks`, `revisions` and
`activities` in memory. `PreparationActivity` is an adapter projection of the
Academic Planner's authoritative study session, **not another stored table**.
All editable entities have `id`, `createdAt`, `updatedAt` (ISO timestamps), and
`origin: sample | session`. Derived counts/progress/overdue/accuracy are not saved.

| Entity                | Principal fields and relationships                                                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Examination`         | name, category, organization, description, nullable examDate/registrationDeadline/preparationStart/durationMinutes/maximumMarks/mockTarget; negativeMarking text; preparation status |
| `ExaminationSubject`  | normalized syllabus node with kind `subject`, examId and null parentId                                                                                                               |
| `SyllabusUnit`        | node with kind `unit`, parent is a subject in the same examination                                                                                                                   |
| `SyllabusTopic`       | node with kind `topic`, parent is a unit in the same examination                                                                                                                     |
| Optional subtopic     | node with kind `subtopic`, parent is a topic; not counted again in the topic denominator                                                                                             |
| All syllabus nodes    | title, description, order, status, priority, estimatedHours, actualHours, nullable lastStudied, notes, nullable courseId/learningTopicId and resourceIds                             |
| `PYQPracticeRecord`   | examId, subjectId, topicId, year, reference, questionType, attemptDate, status, outcome, minutes, difficulty, notes                                                                  |
| `MockTest`            | examId, title, provider, testDate, maximumMarks, marks, nullable totalQuestions/attempted/correct/incorrect/unattempted, minutes, notes                                              |
| `RevisionRecord`      | examId, subjectId, topicId, revisionDate, status, notes, nullable completedAt/nextDate; display revision number derives from chronological same-topic records                        |
| `PreparationActivity` | planner projection: id, studySessionId, examId, optional subjectId/topicId, title, scheduledDate, priority, status, description                                                      |
| `ExamActivity`        | id, examId, message, occurredAt, origin; latest 300 events retained                                                                                                                  |

Types are inferred from Zod schemas; specialized subject/unit/topic types narrow
the normalized node's kind. Typed `save`, `delete` and `move` commands return the
shared `Result<T>` type with validation, conflict or not-found errors.

## Categories and states

- Examination categories: competitive, university, entrance, government,
  certification, other.
- Examination states: not-started, preparing, revision, completed, archived.
- Node states: not-started, in-progress, completed, needs-revision.
- Priority: low, medium, high.
- PYQ types: MCQ, MSQ, NAT, Descriptive, Other. Practice states:
  attempted/reviewed/skipped; outcomes: correct/incorrect/unknown.
- Revision states: pending/scheduled/completed. Overdue is a derived display state.
- Preparation session projection: planned/in-progress/completed. The Phase 03
  adapter must explicitly map its actual status vocabulary when available.

## Validation rules

- Names/titles are trimmed, required and bounded. Optional numbers are represented
  by `null`, never ambiguous empty strings or guessed zeroes. Counts are nonnegative
  integers; hours/time cannot be negative; durations/maxima must be positive.
- Real `YYYY-MM-DD` dates are round-trip validated (including leap days), not only
  regex checked. Preparation cannot start after the exam; registration cannot close
  after it. Dates are optional where configuration may be unknown.
- Negative-marking rules are descriptive, examination-specific configuration.
  No GATE scoring formula, penalty or question count is imposed.
- Mock marks may be negative, but cannot exceed their own maximum. Optional
  question counts must be individually valid and mutually consistent when supplied.
- PYQ skipped records cannot claim a known outcome. Subject and topic must belong
  to the same exam and to each other.
- Completed revisions require a completion timestamp; proposed next date cannot
  precede the revision date. Follow-up suggestions do not create records.
- Preparation requests use Zod, then enforce valid exam/subject/topic ancestry
  before calling any supplied planner action.

## Referential integrity and deletes

1. Every non-examination record belongs to a live examination.
2. Existing syllabus kind/parent and any record's examination are immutable.
   This prevents cycles or accidental cross-examination moves.
3. Sibling positions are normalized after edits/deletes; reorder swaps adjacent nodes.
4. Examination deletion cascades to its complete syllabus, PYQs, mocks, revisions
   and owned activity history, leaving other examinations unchanged.
5. Syllabus deletion removes its descendants and linked PYQ/revision records. It
   does not delete the course, learning topic/resource, unrelated exam or mocks.
6. Archived exam children cannot be changed until the examination is restored.
7. Linked course IDs, topic IDs and resource IDs are references to the shared
   Phase 02 state. New references must exist and agree on course ownership.
   Stale links are projected to null/removed if their source is deleted. Course
   entities and completion statuses are never copied or silently synchronized.

The in-memory store is intentionally not a persistence/authorization boundary.
A later storage implementation will need transactions, uniqueness constraints,
authentication, migrations and durable planner relationship policies; none exist here.
