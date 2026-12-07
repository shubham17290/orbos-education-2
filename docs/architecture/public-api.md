# Public API contract

This document is the stable calling surface of Orb Education. Reorganizing files
must not change the names below. Everything else is an internal implementation
detail.

## Rules

- App routes import other domains only through `@/features/<name>`
  (ESLint blocks `@/features/<name>/...` deep imports).
- Shared primitives are imported from `@/components/ui/*`; features re-export a
  few of them for convenience, but the shared files are the owners.
- Route URLs are part of the API. `/exams` is a permanent alias that redirects to
  `/examinations` for old links.
- State lives in the browser for now (React providers). No HTTP API routes exist
  yet; when they are added, keep the same names/paths documented here.

## Routes

| URL                        | Owner        | Entry component                        |
| -------------------------- | ------------ | -------------------------------------- |
| `/`                        | app          | redirect to `/dashboard`               |
| `/dashboard`               | assignments  | `WorkDashboard`                        |
| `/courses`                 | courses      | `CoursesWorkspace`                     |
| `/courses/[courseId]`      | courses      | `CourseDetail`                         |
| `/planner`                 | planner      | `PlannerOverview`                      |
| `/planner/calendar`        | planner      | `AcademicCalendar`                     |
| `/planner/milestones`      | planner      | `MilestonesView`                       |
| `/planner/progress`        | planner      | `ProgressView`                         |
| `/planner/schedule`        | planner      | `WeeklySchedule`                       |
| `/planner/sessions`        | planner      | `SessionsView`                         |
| `/planner/subjects`        | planner      | `SubjectsView`                         |
| `/examinations`            | exams        | `ExaminationOverview`                  |
| `/examinations/[examId]`   | exams        | `ExaminationDetails`                   |
| `/exams`                   | exams        | redirect to `/examinations` (alias)    |
| `/assignments`             | assignments  | `AssignmentWorkspace`                  |
| `/assignments/[assignmentId]` | assignments | `WorkDetail`                         |
| `/projects`                | assignments  | `AssignmentWorkspace` (projects section)|
| `/projects/[projectId]`    | assignments  | `WorkDetail`                            |
| `/assistant`               | app          | `UpcomingModule`                       |
| `/settings`                | app          | `UpcomingModule`                       |

## Feature APIs

Each feature's only external entry point is `src/features/<name>/index.ts`.

### `@/features/courses`

`CourseDetail`, `CoursesWorkspace`, `CoursesProvider`, `useCourses`,
`createSampleState`, `sampleCourseIds`, `CATEGORY_LABELS`, `COURSE_CATEGORIES`,
`ConfirmDialog`, `FeatureFormDialog`, `EmptyState`, `FormField`, `fieldA11y`,
`SessionNote`, `calculatePercent`, `getCourseProgress`, `getLibraryStats`,
`getSectionProgress`, and the course types.

### `@/features/planner`

`PlannerProvider`, `usePlanner`, `PlannerOverview`, `AcademicCalendar`,
`WorkDeadlineCalendar`, `SessionsView`, `SubjectsView`, `WeeklySchedule`,
`MilestonesView`, `ProgressView`, `PLANNER_SECTIONS`, `sourceCalendarItems`,
and the planner types.

### `@/features/exams`

`ExaminationOverview`, `ExaminationDetails`, `ExaminationsProvider`,
`useExaminations`, `sampleExamIds`, `syllabusProgress`, `topicProgress`,
`percent`, `daysUntil`, `examinationMilestones`, `ExaminationDashboard`,
`ExaminationDashboardPreview`, and the examination types.

### `@/features/assignments`

`AssignmentsProvider`, `useWork`, `AssignmentWorkspace`, `WorkDetail`,
`WorkDashboard`, `sampleAssignmentIds`, `sampleProjectIds`, and the work types.

## Shared modules

| Import                                   | Purpose                                     |
| ---------------------------------------- | ------------------------------------------- |
| `@/components/ui/*`                      | Design-system primitives (single owners)    |
| `@/components/layout/dashboard-shell`    | Authenticated workspace shell               |
| `@/components/calendar/calendar-sources` | Read-only cross-domain calendar projections |
| `@/config/*`                             | Site metadata and domain registry           |
| `@/lib/env`                              | Zod-validated public environment            |
| `@/lib/utils`                            | `cn()`, `assertNever()`                     |
| `@/types/*`                              | Cross-domain types (`Id`, `Result`, …)      |
| `@/data/dashboard`                       | Illustrative dashboard sample data          |

## Test layout

- Unit tests are colocated with their source: `*.test.ts(x)`.
- Playwright specs live in `e2e/*.spec.ts`.
- `npm test` runs Vitest; `npm run test:e2e` builds and runs Playwright.
