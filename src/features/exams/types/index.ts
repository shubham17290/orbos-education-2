import type { z } from 'zod';
import type {
  examinationSchema,
  mockTestSchema,
  pyqSchema,
  revisionSchema,
  syllabusNodeSchema,
} from '../schemas';

export type Examination = z.infer<typeof examinationSchema>;
export type SyllabusNode = z.infer<typeof syllabusNodeSchema>;
export type ExaminationSubject = SyllabusNode & { kind: 'subject' };
export type SyllabusUnit = SyllabusNode & { kind: 'unit' };
export type SyllabusTopic = SyllabusNode & { kind: 'topic' };
export type PYQPracticeRecord = z.infer<typeof pyqSchema>;
export type MockTest = z.infer<typeof mockTestSchema>;
export type RevisionRecord = z.infer<typeof revisionSchema>;
export type Priority = SyllabusNode['priority'];
export type PreparationStatus = SyllabusNode['status'];

/** A relationship to the Academic Planner's session, never a second session store. */
export interface PreparationActivity {
  id: string;
  examId: string;
  subjectId: string | null;
  topicId: string | null;
  title: string;
  scheduledDate: string;
  priority: Priority;
  status: 'planned' | 'in-progress' | 'completed';
  description: string;
  studySessionId: string;
}
export interface ExamActivity {
  id: string;
  examId: string;
  message: string;
  occurredAt: string;
  origin: 'sample' | 'session';
}
export interface ExamsState {
  examinations: Examination[];
  nodes: SyllabusNode[];
  pyqs: PYQPracticeRecord[];
  mocks: MockTest[];
  revisions: RevisionRecord[];
  activities: ExamActivity[];
}
export type EditableTable = Exclude<keyof ExamsState, 'activities'>;
export type ExamRecord = ExamsState[EditableTable][number];
export type ExamCommand =
  | {
      [K in EditableTable]: { type: 'save'; table: K; record: ExamsState[K][number] };
    }[EditableTable]
  | { type: 'delete'; table: EditableTable; id: string }
  | { type: 'move'; id: string; direction: -1 | 1 };
export interface CommandMeta {
  eventId: string;
  now: string;
}
