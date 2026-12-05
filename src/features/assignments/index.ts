/** Public frontend API: academic work owns records, planner owns sessions. */
export { AssignmentsProvider, useWork } from './state/provider';
export { AssignmentWorkspace } from './components/workspace';
export { WorkDetail } from './components/detail';
export { WorkDashboard } from './components/dashboard';
export { sampleAssignmentIds, sampleProjectIds } from './data/sample';
export type {
  Assignment,
  Project,
  Task,
  Subtask,
  Submission,
  ResourceReference,
  WorkState,
} from './types';
