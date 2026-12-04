/** Public API of Examination Preparation Management. Frontend state only. */
export { ExaminationOverview } from './components/exam-overview';
export { ExaminationDetails } from './components/exam-details';
export { ExaminationsProvider, useExaminations } from './state/exams-provider';
export { sampleExamIds } from './data/sample-data';
export { syllabusProgress, topicProgress, percent, daysUntil } from './lib/analytics';
export type {
  ExaminationPlannerAdapter,
  PreparationRequest,
  ExamMilestone,
} from './integrations/planner';
export { examinationMilestones } from './integrations/planner';
export type {
  Examination,
  ExaminationSubject,
  SyllabusUnit,
  SyllabusTopic,
  PYQPracticeRecord,
  MockTest,
  RevisionRecord,
  PreparationActivity,
  ExamsState,
} from './types';
export { ExaminationDashboard, ExaminationDashboardPreview } from './components/dashboard-preview';
