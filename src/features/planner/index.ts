/**
 * Public API of the `planner` feature — Academic Planning & Study Schedule
 * Management (Phase 03).
 *
 * App routes and other features must import from `@/features/planner` only;
 * deep imports are blocked by ESLint (see eslint.config.mjs).
 */
export { PlannerProvider } from './state/planner-provider';
export { usePlanner } from './state/planner-context';
export { PlannerOverview } from './components/planner-overview';
export { AcademicCalendar, WorkDeadlineCalendar } from './components/academic-calendar';
export { SessionsView } from './components/sessions-view';
export { SubjectsView } from './components/subjects-view';
export { WeeklySchedule } from './components/weekly-schedule';
export { MilestonesView } from './components/milestones-view';
export { ProgressView } from './components/progress-view';
export { PLANNER_SECTIONS } from './constants';
export type {
  AcademicEvent,
  CalendarItem,
  CalendarItemType,
  EventType,
  Milestone,
  MilestoneStatus,
  PlannerState,
  Priority,
  SessionStatus,
  StudySession,
  Subject,
} from './types';
export { sourceCalendarItems } from './lib/calendar';
